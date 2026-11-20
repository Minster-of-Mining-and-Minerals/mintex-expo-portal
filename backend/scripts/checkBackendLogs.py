import paramiko

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect("10.100.14.6", username="server-mom", password="mom_server", timeout=30)
stdin, stdout, stderr = ssh.exec_command("cd ~/Projects/mintex-expo-portal && docker compose logs --tail 50 backend")
print(stdout.read().decode())
print(stderr.read().decode())
ssh.close()

