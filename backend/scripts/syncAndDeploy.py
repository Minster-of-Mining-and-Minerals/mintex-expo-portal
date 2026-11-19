import os
import time
import paramiko

SERVER_IP = '10.100.14.6'
SERVER_USER = 'server-mom'
SERVER_PASS = 'mom_server'
REMOTE_BASE = '/home/server-mom/Projects/mintex-expo-portal'

CHANGED_FILES = [
    'backend/controllers/registration/registrationSubmissionController.js',
    'frontend/src/app/[locale]/(private)/attendance/page.tsx',
    'frontend/src/app/[locale]/(private)/registrations/submissions/page.tsx',
    'frontend/src/app/[locale]/(private)/schedules/page.tsx',
    'frontend/src/components/ui/dropdown-menu.tsx',
    'frontend/src/components/ui/select.tsx',
    'frontend/src/features/dashboard/DashboardChartCard.tsx',
    'frontend/src/features/dashboard/DashboardStatCard.tsx',
    'frontend/src/features/dashboard/DashboardView.tsx',
]

def ensure_remote_dir(sftp, remote_dir):
    parts = remote_dir.strip('/').split('/')
    cur = ''
    for part in parts:
        cur += '/' + part
        try:
            sftp.stat(cur)
        except IOError:
            sftp.mkdir(cur)

def main():
    print(f"Connecting to {SERVER_USER}@{SERVER_IP}...")
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect(SERVER_IP, username=SERVER_USER, password=SERVER_PASS, timeout=30)

    sftp = ssh.open_sftp()

    print("\nUploading changed files via SFTP...")
    for rel_path in CHANGED_FILES:
        local_path = os.path.normpath(os.path.join(os.getcwd(), rel_path))
        remote_path = f"{REMOTE_BASE}/{rel_path.replace(os.sep, '/')}"
        remote_dir = os.path.dirname(remote_path)
        
        ensure_remote_dir(sftp, remote_dir)
        print(f"  Uploading {rel_path} -> {remote_path}")
        sftp.put(local_path, remote_path)

    sftp.close()
    print("All files uploaded successfully.")

    # Rebuild containers
    print("\nRebuilding backend and frontend Docker containers...")
    build_cmd = f"cd {REMOTE_BASE} && docker compose build backend frontend"
    stdin, stdout, stderr = ssh.exec_command(build_cmd, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nRecreating backend and frontend containers...")
    up_cmd = f"cd {REMOTE_BASE} && docker compose up -d --force-recreate backend frontend"
    stdin, stdout, stderr = ssh.exec_command(up_cmd, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nRestarting Nginx to refresh reverse proxy routing...")
    nginx_cmd = "docker restart mintex-expo-nginx"
    stdin, stdout, stderr = ssh.exec_command(nginx_cmd, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nWaiting 15 seconds for services to become healthy...")
    time.sleep(15)

    print("\nChecking container status:")
    ps_cmd = f"cd {REMOTE_BASE} && docker compose ps"
    stdin, stdout, stderr = ssh.exec_command(ps_cmd)
    print(stdout.read().decode('utf-8', errors='replace'))

    print("\n--- Verifying Endpoints ---")
    
    print("\n[1] Public Registration Cards on Port 4004 (backend):")
    stdin, stdout, stderr = ssh.exec_command('curl -s http://127.0.0.1:4004/api/public/registration/cards')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[2] Frontend Landing Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[3] Frontend Submissions Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/registrations/submissions')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[4] Frontend Dashboard Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/dashboard')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    ssh.close()
    print("\nDeployment and verification complete!")

if __name__ == '__main__':
    main()

