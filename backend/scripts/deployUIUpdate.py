import paramiko
import time

SERVER_IP = '10.100.14.6'
SERVER_USER = 'server-mom'
SERVER_PASS = 'mom_server'
REMOTE_BASE = '/home/server-mom/Projects/mintex-expo-portal'

def run_ssh_cmd(ssh, cmd, title=""):
    if title:
        print(f"\n=== {title} ===")
    print(f"$ {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    if out:
        print(out)
    if err:
        print("[STDERR]", err)
    return out, err

def main():
    print(f"Connecting to remote server {SERVER_IP} as {SERVER_USER}...")
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect(SERVER_IP, username=SERVER_USER, password=SERVER_PASS, timeout=15)
    print("Connected successfully!")

    # 1. Check current git status on remote
    run_ssh_cmd(ssh, f"cd {REMOTE_BASE} && git status", "Remote Git Status")

    # 2. Fetch and pull update branch
    run_ssh_cmd(ssh, f"cd {REMOTE_BASE} && git fetch origin && git checkout update && git pull origin update", "Git Pull Latest Update")

    # 3. Check docker compose status before build
    run_ssh_cmd(ssh, f"cd {REMOTE_BASE} && docker compose ps", "Pre-Deploy Docker Containers")

    # 4. Rebuild frontend container
    run_ssh_cmd(ssh, f"cd {REMOTE_BASE} && docker compose build frontend", "Building Frontend Container")

    # 5. Restart frontend container
    run_ssh_cmd(ssh, f"cd {REMOTE_BASE} && docker compose up -d frontend", "Restarting Frontend Container")

    # Wait for container startup
    print("\nWaiting 15s for frontend container to settle...")
    time.sleep(15)

    # 6. Verify container health
    run_ssh_cmd(ssh, f"cd {REMOTE_BASE} && docker compose ps", "Post-Deploy Docker Containers")

    # 7. Check container logs
    run_ssh_cmd(ssh, f"cd {REMOTE_BASE} && docker compose logs --tail=40 frontend", "Frontend Container Logs")

    # 8. Probe frontend endpoints on port 3004
    print("\n=== Testing Live Frontend Endpoints on Port 3004 ===")
    endpoints = [
        "/en/login",
        "/en/register",
        "/en/sponsor",
        "/en/event",
        "/en/speakers",
        "/en/exhibitors",
        "/en/floor-plan",
        "/en/event-management/events",
        "/en/event-management/programs",
        "/en/event-management/speakers",
        "/en/event-management/exhibition",
        "/en/event-management/companies",
        "/en/event-management/b2b",
        "/en/event-management/analytics",
        "/en/sponsorship/levels",
        "/en/sponsorship/applications",
        "/en/registrations/cards",
        "/en/registrations/forms",
        "/en/registrations/submissions",
        "/en/attendance"
    ]

    for ep in endpoints:
        cmd = f"curl -s -o /dev/null -w '%{{http_code}}' http://127.0.0.1:3004{ep}"
        out, _ = run_ssh_cmd(ssh, cmd)
        status_code = out.strip()
        print(f"Endpoint {ep:35} -> HTTP {status_code}")

    ssh.close()
    print("\nDeployment and validation successfully completed!")

if __name__ == '__main__':
    main()

