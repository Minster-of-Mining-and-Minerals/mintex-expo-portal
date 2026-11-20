import paramiko

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect("10.100.14.6", username="server-mom", password="mom_server", timeout=30)
stdin, stdout, stderr = ssh.exec_command('cd ~/Projects/mintex-expo-portal && docker compose exec -T db sh -c "psql -U \\$POSTGRES_USER -d \\$POSTGRES_DB -c \\"SELECT role_id, name FROM roles;\\""')
print(stdout.read().decode())
print(stderr.read().decode())
ssh.close()
