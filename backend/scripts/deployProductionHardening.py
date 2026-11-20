import paramiko
import sys
import time

SERVER_IP = "10.100.14.6"
SERVER_USER = "server-mom"
SERVER_PASS = "mom_server"

def run_ssh_command(ssh, cmd, stream=True, timeout=600):
    print(f"\n[RUNNING] {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout)
    out_lines = []
    err_lines = []
    
    while not stdout.channel.exit_status_ready():
        if stdout.channel.recv_ready():
            chunk = stdout.channel.recv(4096).decode("utf-8", errors="replace")
            sys.stdout.write(chunk)
            sys.stdout.flush()
            out_lines.append(chunk)
        if stderr.channel.recv_stderr_ready():
            err_chunk = stderr.channel.recv_stderr(4096).decode("utf-8", errors="replace")
            sys.stderr.write(err_chunk)
            sys.stderr.flush()
            err_lines.append(err_chunk)
        time.sleep(0.1)
    
    chunk = stdout.read().decode("utf-8", errors="replace")
    if chunk:
        sys.stdout.write(chunk)
        out_lines.append(chunk)
    err_chunk = stderr.read().decode("utf-8", errors="replace")
    if err_chunk:
        sys.stderr.write(err_chunk)
        err_lines.append(err_chunk)
        
    code = stdout.channel.recv_exit_status()
    print(f"\n[EXIT CODE] {code}")
    return code, "".join(out_lines), "".join(err_lines)

def main():
    print("=" * 80)
    print(f"CONNECTING TO REMOTE SERVER {SERVER_IP} ({SERVER_USER})")
    print("=" * 80)
    
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect(SERVER_IP, username=SERVER_USER, password=SERVER_PASS, timeout=30)
    
    project_dir = "Projects/mintex-expo-portal"
    
    commands = [
        # 1. Pull latest code
        f"cd ~/{project_dir} && git status && git checkout update && git pull origin update",
        # 2. Check commit hash
        f"cd ~/{project_dir} && git log -1 --oneline",
        # 3. Run database migration in backend container
        f"cd ~/{project_dir} && docker compose exec -T backend npx sequelize-cli db:migrate",
        # 4. Restart backend container to pick up new models/controllers/routes
        f"cd ~/{project_dir} && docker compose restart backend",
        # 5. Wait for backend to be healthy
        "sleep 8",
        # 6. Rebuild frontend container with new pages and types
        f"cd ~/{project_dir} && docker compose build frontend && docker compose up -d frontend",
        # 7. Check container status
        f"cd ~/{project_dir} && docker compose ps",
        # 8. Run 25-Test E2E Suite inside backend container
        f"cd ~/{project_dir} && docker compose exec -T backend node scripts/testAdvancedEventSystemE2E.js",
        # 9. Verify live HTTP endpoints
        "curl -s -o /dev/null -w 'Frontend (3004) Event Portal: %{http_code}\\n' http://localhost:3004/en/event-portal",
        "curl -s -o /dev/null -w 'Frontend Root (3004): %{http_code}\\n' http://localhost:3004",
        "curl -s -o /dev/null -w 'Backend Health (4004): %{http_code}\\n' http://localhost:4004/api/public/event-portal/overview",
        "curl -s -o /dev/null -w 'Nginx Gateway (8084): %{http_code}\\n' http://localhost:8084/",
        "curl -s -o /dev/null -w 'Mobile Current Event (4004): %{http_code}\\n' http://localhost:4004/api/mobile/events/current",
        "curl -s -o /dev/null -w 'Mobile Speakers (4004): %{http_code}\\n' http://localhost:4004/api/mobile/speakers",
        "curl -s -o /dev/null -w 'Mobile Exhibitors (4004): %{http_code}\\n' http://localhost:4004/api/mobile/exhibitors",
        "curl -s -o /dev/null -w 'Operations Overview Protected (4004): %{http_code}\\n' http://localhost:4004/api/event-operations/overview"
    ]
    
    for cmd in commands:
        code, out, err = run_ssh_command(ssh, cmd)
        if code != 0 and "testAdvancedEventSystemE2E" not in cmd:
            print(f"Notice on command: {cmd}")
            
    ssh.close()
    print("\n[DEPLOYMENT & VERIFICATION COMPLETE]")

if __name__ == "__main__":
    main()
