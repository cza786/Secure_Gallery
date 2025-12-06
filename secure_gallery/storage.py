import os
import uuid
import shutil

UPLOAD_DIR = "uploads"

if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

def save_secure_image(upload_file):
    """
    Saves an uploaded file to the secure storage.
    Returns the file ID and the full path.
    """
    file_id = str(uuid.uuid4())
    # Preserve extension if possible, default to nothing or handle in caller
    filename = upload_file.filename
    ext = os.path.splitext(filename)[1]
    saved_filename = f"{file_id}{ext}"
    
    file_path = os.path.join(UPLOAD_DIR, saved_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(upload_file.file, buffer)
        
    return file_id, file_path, saved_filename

def load_secure_image(file_id):
    """
    Retrieves the file path for a given file ID.
    This is a simplified version; in a real app, you'd look up a DB.
    Here we search the directory.
    """
    for filename in os.listdir(UPLOAD_DIR):
        if filename.startswith(file_id):
            return os.path.join(UPLOAD_DIR, filename)
    return None
