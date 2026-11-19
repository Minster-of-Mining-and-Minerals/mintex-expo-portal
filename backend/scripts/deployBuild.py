import paramiko
import time

import paramiko
import time

def execute_build():
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect('10.100.14.6', username='server-mom', password='mom_server', timeout=30)

    print("Pulling latest git changes from update branch...")
    cmd_pull = 'cd /home/server-mom/Projects/mintex-expo-portal && git checkout update && git pull origin update'
    stdin, stdout, stderr = ssh.exec_command(cmd_pull, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nRebuilding containers: backend and frontend...")
    cmd_build = 'cd /home/server-mom/Projects/mintex-expo-portal && docker compose build backend frontend'
    stdin, stdout, stderr = ssh.exec_command(cmd_build, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nRecreating updated containers...")
    cmd_up = 'cd /home/server-mom/Projects/mintex-expo-portal && docker compose up -d --force-recreate backend frontend'
    stdin, stdout, stderr = ssh.exec_command(cmd_up, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nRestarting Nginx to refresh proxy upstream routing...")
    cmd_nginx = 'docker restart mintex-expo-nginx'
    stdin, stdout, stderr = ssh.exec_command(cmd_nginx, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nWaiting 15 seconds for containers to initialize...")
    time.sleep(15)

    print("\nChecking container status:")
    cmd_ps = 'cd /home/server-mom/Projects/mintex-expo-portal && docker compose ps'
    stdin, stdout, stderr = ssh.exec_command(cmd_ps)
    print(stdout.read().decode('utf-8', errors='replace'))

    print("\nTesting public registration endpoint on port 4004 (backend):")
    cmd_test_be = 'curl -s http://127.0.0.1:4004/api/public/registration/cards'
    stdin, stdout, stderr = ssh.exec_command(cmd_test_be)
    print(stdout.read().decode('utf-8', errors='replace')[:400])

    print("\nTesting dashboard stats endpoint on port 4004 (backend):")
    cmd_test_dash = 'curl -s http://127.0.0.1:4004/api/dashboard/stats'
    stdin, stdout, stderr = ssh.exec_command(cmd_test_dash)
    print(stdout.read().decode('utf-8', errors='replace')[:400])

    print("\nTesting public frontend registration page on port 3004:")
    cmd_test_fe = 'curl -s -I http://127.0.0.1:3004/en/register'
    stdin, stdout, stderr = ssh.exec_command(cmd_test_fe)
    print(stdout.read().decode('utf-8', errors='replace'))

    print("\nTesting frontend submissions page on port 3004:")
    cmd_test_sub = 'curl -s -I http://127.0.0.1:3004/en/registrations/submissions'
    stdin, stdout, stderr = ssh.exec_command(cmd_test_sub)
    print(stdout.read().decode('utf-8', errors='replace'))

    print("\nTesting frontend dashboard page on port 3004:")
    cmd_test_dash_fe = 'curl -s -I http://127.0.0.1:3004/en/dashboard'
    stdin, stdout, stderr = ssh.exec_command(cmd_test_dash_fe)
    print(stdout.read().decode('utf-8', errors='replace'))

    ssh.close()

if __name__ == '__main__':
    execute_build()


