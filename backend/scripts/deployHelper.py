import paramiko

def execute_remote():
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect('10.100.14.6', username='server-mom', password='mom_server', timeout=30)

    print("Building backend with --no-cache...")
    cmd_build = 'cd /home/server-mom/Projects/mintex-expo-portal && docker compose build --no-cache backend'
    stdin, stdout, stderr = ssh.exec_command(cmd_build, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nRecreating backend container...")
    cmd_up = 'cd /home/server-mom/Projects/mintex-expo-portal && docker compose up -d --force-recreate backend'
    stdin, stdout, stderr = ssh.exec_command(cmd_up, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nChecking backend logs:")
    cmd_logs = 'sleep 5 && docker logs --tail=40 mintex-expo-backend'
    stdin, stdout, stderr = ssh.exec_command(cmd_logs)
    print(stdout.read().decode('utf-8', errors='replace'))

    print("\nSeeding registration forms and cards:")
    cmd_seed = 'docker exec mintex-expo-backend node scripts/seedRegistrationData.js'
    stdin, stdout, stderr = ssh.exec_command(cmd_seed)
    print(stdout.read().decode('utf-8', errors='replace'))

    print("\nTesting public registration cards endpoint:")
    cmd_curl = 'curl -s http://127.0.0.1:4004/api/public/registration/cards'
    stdin, stdout, stderr = ssh.exec_command(cmd_curl)
    print(stdout.read().decode('utf-8', errors='replace')[:400])

    ssh.close()

if __name__ == '__main__':
    execute_remote()
