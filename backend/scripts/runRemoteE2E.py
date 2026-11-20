import paramiko

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect("10.100.14.6", username="server-mom", password="mom_server", timeout=30)

# Upload updated test script
sftp = ssh.open_sftp()
sftp.put(
    r"c:\Users\Amanuel Daniel\Desktop\MoM\projects\MintexExpo\mintex-expo-portal\backend\scripts\testAdvancedEventSystemE2E.js",
    "/home/server-mom/Projects/mintex-expo-portal/backend/scripts/testAdvancedEventSystemE2E.js"
)
sftp.close()

# Copy into running container and execute
cmd = "cd ~/Projects/mintex-expo-portal && docker compose cp backend/scripts/testAdvancedEventSystemE2E.js backend:/app/scripts/testAdvancedEventSystemE2E.js && docker compose exec -T backend node scripts/testAdvancedEventSystemE2E.js"
print("[RUNNING]", cmd)
stdin, stdout, stderr = ssh.exec_command(cmd)
print("OUT:\n", stdout.read().decode())
print("ERR:\n", stderr.read().decode())
ssh.close()

