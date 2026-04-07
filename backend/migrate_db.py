import sqlite3

def migrate():
    conn = sqlite3.connect('sql_app.db')
    cursor = conn.cursor()
    
    print("Checking for missing columns...")
    
    # 1. Add 'deadline' to 'action_items' if it doesn't exist
    try:
        cursor.execute("ALTER TABLE action_items ADD COLUMN deadline TEXT")
        print("[+] Added 'deadline' column to 'action_items' table.")
    except sqlite3.OperationalError:
        print("[*] 'deadline' column already exists in 'action_items'.")
        
    # 2. Add 'status' to 'meetings' if it doesn't exist
    try:
        cursor.execute("ALTER TABLE meetings ADD COLUMN status TEXT DEFAULT 'completed'")
        print("[+] Added 'status' column to 'meetings' table.")
    except sqlite3.OperationalError:
        print("[*] 'status' column already exists in 'meetings'.")
        
    conn.commit()
    conn.close()
    print("Migration complete.")

if __name__ == "__main__":
    migrate()
