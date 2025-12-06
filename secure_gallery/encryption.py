from cryptography.fernet import Fernet
import os

KEY_FILE = "secret.key"

def load_key():
    """
    Loads the key from the current directory named `secret.key`
    """
    if not os.path.exists(KEY_FILE):
        generate_key()
    return open(KEY_FILE, "rb").read()

def generate_key():
    """
    Generates a key and save it into a file
    """
    key = Fernet.generate_key()
    with open(KEY_FILE, "wb") as key_file:
        key_file.write(key)

def encrypt_image(file_path):
    """
    Encrypts the image at the given path.
    Returns the path to the encrypted image.
    """
    key = load_key()
    f = Fernet(key)

    with open(file_path, "rb") as file:
        file_data = file.read()

    encrypted_data = f.encrypt(file_data)
    
    encrypted_path = file_path + ".enc"
    with open(encrypted_path, "wb") as file:
        file.write(encrypted_data)
        
    return encrypted_path

def decrypt_image(file_path):
    """
    Decrypts the image at the given path.
    Returns the path to the decrypted image.
    """
    key = load_key()
    f = Fernet(key)

    with open(file_path, "rb") as file:
        encrypted_data = file.read()

    decrypted_data = f.decrypt(encrypted_data)
    
    # Remove .enc extension if present, otherwise append .dec
    if file_path.endswith(".enc"):
        decrypted_path = file_path[:-4]
    else:
        decrypted_path = file_path + ".dec"
        
    with open(decrypted_path, "wb") as file:
        file.write(decrypted_data)
        
    return decrypted_path
