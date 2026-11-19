import paramiko
import time

def execute_build():
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect('10.100.14.6', username='server-mom', password='mom_server', timeout=30)

    # Rebuild backend and frontend
    print("Rebuilding containers: backend and frontend...")
    cmd = 'cd /home/server-mom/Projects/mintex-expo-portal && docker compose build backend frontend'
    stdin, stdout, stderr = ssh.exec_command(cmd, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nStarting updated containers...")
    cmd_up = 'cd /home/server-mom/Projects/mintex-expo-portal && docker compose up -d'
    stdin, stdout, stderr = ssh.exec_command(cmd_up, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nWaiting 15 seconds for containers to initialize...")
    time.sleep(15)

    print("\nChecking container status:")
    cmd_ps = 'cd /home/server-mom/Projects/mintex-expo-portal && docker compose ps'
    stdin, stdout, stderr = ssh.exec_command(cmd_ps)
    print(stdout.read().decode('utf-8', errors='replace'))

    print("\nRunning database seeder inside backend container...")
    cmd_seed = 'docker exec mintex-expo-backend node scripts/seedRegistrationData.js'
    stdin, stdout, stderr = ssh.exec_command(cmd_seed)
    print(stdout.read().decode('utf-8', errors='replace'))
    err_seed = stderr.read().decode('utf-8', errors='replace')
    if err_seed: print("[STDERR SEED]", err_seed)

    print("\nTesting public registration endpoint on port 4004 (backend):")
    cmd_test_be = 'curl -s http://127.0.0.1:4004/api/public/registration/cards'
    stdin, stdout, stderr = ssh.exec_command(cmd_test_be)
    print(stdout.read().decode('utf-8', errors='replace')[:400])

    print("\nTesting public frontend registration page on port 3004:")
    cmd_test_fe = 'curl -s -I http://127.0.0.1:3004/en/register'
    stdin, stdout, stderr = ssh.exec_command(cmd_test_fe)
    print(stdout.read().decode('utf-8', errors='replace'))

    print("\nTesting nginx portal endpoint on port 8084:")
    cmd_test_nginx = 'curl -s -I http://127.0.0.1:8084/en/register'
    stdin, stdout, stderr = ssh.exec_command(cmd_test_nginx)
    print(stdout.read().decode('utf-8', errors='replace'))

    ssh.close()

if __name__ == '__main__':
    execute_build()

