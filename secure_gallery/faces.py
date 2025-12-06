try:
    import face_recognition
    FACE_RECOGNITION_AVAILABLE = True
except ImportError:
    FACE_RECOGNITION_AVAILABLE = False
    print("Warning: face_recognition module not found. Face features will be disabled.")

import numpy as np
from PIL import Image

def detect_faces(image_path):
    """
    Detects faces in an image and returns their encodings.
    Returns a list of face encodings (128-dimensional vectors).
    """
    if not FACE_RECOGNITION_AVAILABLE:
        return {"face_count": 0, "encodings": [], "locations": [], "error": "Face recognition module not installed"}

    try:
        # Load image
        image = face_recognition.load_image_file(image_path)
        
        # Find all face locations
        face_locations = face_recognition.face_locations(image)
        
        # Get face encodings
        face_encodings = face_recognition.face_encodings(image, face_locations)
        
        # Convert to list of lists for JSON serialization
        encodings_list = [encoding.tolist() for encoding in face_encodings]
        
        return {
            "face_count": len(face_encodings),
            "encodings": encodings_list,
            "locations": face_locations
        }
    except Exception as e:
        print(f"Error detecting faces: {e}")
        return {
            "face_count": 0,
            "encodings": [],
            "locations": [],
            "error": str(e)
        }

def compare_faces(encoding1, encoding2, tolerance=0.6):
    """
    Compares two face encodings and returns similarity.
    Lower distance means more similar.
    """
    if not FACE_RECOGNITION_AVAILABLE:
        return False, 1.0

    if not encoding1 or not encoding2:
        return False, 1.0
    
    # Convert to numpy arrays
    enc1 = np.array(encoding1)
    enc2 = np.array(encoding2)
    
    # Calculate face distance
    distance = face_recognition.face_distance([enc1], enc2)[0]
    
    # Check if faces match
    is_match = distance <= tolerance
    
    return is_match, float(distance)

def detect_faces_in_memory(file_stream):
    """
    Detects faces in an image file stream (bytes) and returns their encodings.
    """
    if not FACE_RECOGNITION_AVAILABLE:
        return {"face_count": 0, "encodings": [], "locations": [], "error": "Face recognition module not installed"}

    try:
        # Load image from stream
        image = face_recognition.load_image_file(file_stream)
        
        # Find all face locations
        face_locations = face_recognition.face_locations(image)
        
        # Get face encodings
        face_encodings = face_recognition.face_encodings(image, face_locations)
        
        # Convert to list of lists for JSON serialization
        encodings_list = [encoding.tolist() for encoding in face_encodings]
        
        return {
            "face_count": len(face_encodings),
            "encodings": encodings_list,
            "locations": face_locations
        }
    except Exception as e:
        print(f"Error detecting faces in memory: {e}")
        return {
            "face_count": 0,
            "encodings": [],
            "locations": [],
            "error": str(e)
        }

def batch_detect_faces_in_memory(files_data):
    """
    Detects faces in multiple in-memory images.
    Args:
        files_data: List of tuples (filename, file_bytes)
    Returns:
        Dictionary mapping filenames to face detection results
    """
    results = {}
    
    for filename, file_bytes in files_data:
        results[filename] = detect_faces_in_memory(file_bytes)
    
    return results

def cluster_faces(all_encodings_by_path, tolerance=0.6):
    """
    Clusters face encodings from multiple images by identity.
    Returns all groups (even singletons) in the format:
    [{ "face_id": "Person_1", "face_uris": [...] }]
    """
    face_groups = []
    face_id_counter = 1
    
    # Flatten all encodings with their source paths
    all_faces = []
    for path, data in all_encodings_by_path.items():
        if data.get("encodings"):
            for encoding in data["encodings"]:
                all_faces.append({
                    "path": path,
                    "encoding": np.array(encoding)
                })
    
    # Greedy clustering algorithm
    used_indices = set()
    
    for i, face_a in enumerate(all_faces):
        if i in used_indices:
            continue
        
        # Start a new group with this face
        group = {
            "face_id": f"Person_{face_id_counter}",
            "matched_uris": [face_a["path"]],
            "representative_encoding": face_a["encoding"]
        }
        used_indices.add(i)
        
        # Find all matching faces
        for j, face_b in enumerate(all_faces):
            if j in used_indices:
                continue
            
            # Calculate distance between faces
            if FACE_RECOGNITION_AVAILABLE:
                distance = face_recognition.face_distance([face_a["encoding"]], face_b["encoding"])[0]
            else:
                distance = 1.0 # No match if module missing
            
            if distance <= tolerance:
                # Only add if this path isn't already in the group
                if face_b["path"] not in group["matched_uris"]:
                    group["matched_uris"].append(face_b["path"])
                used_indices.add(j)
        
        # Add group to results (including singletons)
        # Remove the encoding from the result (not JSON serializable)
        del group["representative_encoding"]
        face_groups.append(group)
        face_id_counter += 1
    
    return face_groups
