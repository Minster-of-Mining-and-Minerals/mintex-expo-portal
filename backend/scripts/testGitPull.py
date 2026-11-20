import paramiko

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect("10.100.14.6", username="server-mom", password="mom_server", timeout=30)
stdin, stdout, stderr = ssh.exec_command('cd ~/Projects/mintex-expo-portal && git pull origin update')
print("OUT:", stdout.read().decode())
print("ERR:", stderr.read().decode())
ssh.close()

