from PIL import Image
import imagehash
import os

def detect_duplicate(image1_path, image2_path):
    """
    Detects if two images are duplicates using perceptual hashing.
    Returns a tuple (is_duplicate, score).
    Score is the hamming distance (0 means identical).
    """
    try:
        hash1 = imagehash.average_hash(Image.open(image1_path))
        hash2 = imagehash.average_hash(Image.open(image2_path))
        
        # Hamming distance
        score = hash1 - hash2
        
        # Threshold for duplicate (0 is exact match, < 5 is very similar)
        is_duplicate = score < 5
        
        return is_duplicate, score
    except Exception as e:
        print(f"Error in duplicate detection: {e}")
        return False, -1
