from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import os
import shutil
from secure_gallery.encryption import encrypt_image, decrypt_image
from secure_gallery.hashing import generate_hash
from secure_gallery.duplicates import detect_duplicate
from secure_gallery.storage import save_secure_image, load_secure_image
from secure_gallery.faces import detect_faces, compare_faces, cluster_faces

app = FastAPI()

# Allow all origins for development, especially for Expo Go on LAN
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Secure Gallery Backend is running"}

@app.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    try:
        file_id, file_path, filename = save_secure_image(file)
        return {"id": file_id, "filename": filename, "path": file_path}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/encrypt")
async def encrypt_endpoint(file_id: str = Form(...)):
    file_path = load_secure_image(file_id)
    if not file_path:
        raise HTTPException(status_code=404, detail="File not found")
    
    try:
        encrypted_path = encrypt_image(file_path)
        return FileResponse(encrypted_path, media_type="application/octet-stream", filename=os.path.basename(encrypted_path))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/decrypt")
async def decrypt_endpoint(file_id: str = Form(...)):
    # Assuming file_id points to the original uploaded file, 
    # but we need to find the encrypted version or the user uploads the encrypted file.
    # For this flow, let's assume we are decrypting a file that was just encrypted 
    # or we are passing the ID of the encrypted file.
    
    # Simplified: We look for the file. If it has .enc extension, we decrypt it.
    # If not, we assume it's the original and look for .enc version.
    
    file_path = load_secure_image(file_id)
    if not file_path:
        # Try finding with .enc appended
        file_path = load_secure_image(file_id + ".enc")
        
    if not file_path:
         raise HTTPException(status_code=404, detail="File not found")

    try:
        # If the file found is not encrypted (doesn't end with .enc), check if there is a .enc version
        if not file_path.endswith(".enc"):
             if os.path.exists(file_path + ".enc"):
                 file_path = file_path + ".enc"
             else:
                 raise HTTPException(status_code=400, detail="File is not encrypted")

        decrypted_path = decrypt_image(file_path)
        return FileResponse(decrypted_path, media_type="image/jpeg", filename=os.path.basename(decrypted_path))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/hash")
async def hash_endpoint(file_id: str = Form(...)):
    file_path = load_secure_image(file_id)
    if not file_path:
        raise HTTPException(status_code=404, detail="File not found")
    
    try:
        file_hash = generate_hash(file_path)
        return {"hash": file_hash}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/detect-duplicate")
async def detect_duplicate_endpoint(file_id_1: str = Form(...), file_id_2: str = Form(...)):
    path1 = load_secure_image(file_id_1)
    path2 = load_secure_image(file_id_2)
    
    if not path1 or not path2:
        raise HTTPException(status_code=404, detail="One or both files not found")
    
    try:
        is_duplicate, score = detect_duplicate(path1, path2)
        return {"is_duplicate": is_duplicate, "score": float(score)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/load/{file_id}")
async def load_image_endpoint(file_id: str):
    file_path = load_secure_image(file_id)
    if not file_path:
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path)

@app.post("/detect-faces")
async def detect_faces_endpoint(file_id: str = Form(...)):
    file_path = load_secure_image(file_id)
    if not file_path:
        raise HTTPException(status_code=404, detail="File not found")
    
    try:
        result = detect_faces(file_path)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/compare-faces")
async def compare_faces_endpoint(encoding1: list = Form(...), encoding2: list = Form(...)):
    try:
        is_match, distance = compare_faces(encoding1, encoding2)
        return {"is_match": is_match, "distance": float(distance)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/scan_faces")
async def scan_faces_endpoint(files: list[UploadFile] = File(...)):
    """
    Batch face recognition endpoint.
    Accepts multiple images, detects faces, and groups them by identity.
    Processes images in-memory without saving to disk.
    """
    import time
    from io import BytesIO
    
    start_time = time.time()
    
    try:
        # Read all files into memory
        files_data = []
        original_uris = []
        
        for file in files:
            content = await file.read()
            # Convert bytes to file-like object for face_recognition
            file_stream = BytesIO(content)
            files_data.append((file.filename, file_stream))
            original_uris.append(file.filename)
        
        # Detect faces in all images (in-memory)
        # Note: We need to import the new function
        from secure_gallery.faces import batch_detect_faces_in_memory
        all_encodings = batch_detect_faces_in_memory(files_data)
        
        # Cluster faces by identity
        # The cluster_faces function now returns the requested JSON structure
        face_groups = cluster_faces(all_encodings, tolerance=0.6)
        
        processing_time = time.time() - start_time
        
        # Count total faces
        total_faces = sum(data.get("face_count", 0) for data in all_encodings.values())
        
        return {
            "results": face_groups,
            "total_faces": total_faces,
            "total_groups": len(face_groups),
            "processing_time": round(processing_time, 2),
            "images_processed": len(files)
        }
    
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Face scanning failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    # Listen on all interfaces so it's accessible from LAN
    uvicorn.run(app, host="0.0.0.0", port=8000)
