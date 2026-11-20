import paramiko

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect("10.100.14.6", username="server-mom", password="mom_server", timeout=30)

curls = [
    ("Frontend Direct (3004)", "curl -s -o /dev/null -w '%{http_code}' -L http://localhost:3004/en/event"),
    ("Frontend Portal (3004)", "curl -s -o /dev/null -w '%{http_code}' -L http://localhost:3004/en/floor-plan"),
    ("Backend Overview (4004)", "curl -s -o /dev/null -w '%{http_code}' http://localhost:4004/api/public/event-portal/overview"),
    ("Nginx Gateway (8084)", "curl -s -o /dev/null -w '%{http_code}' -L http://localhost:8084/en/event"),
    ("Mobile Current Event (4004)", "curl -s -o /dev/null -w '%{http_code}' http://localhost:4004/api/mobile/events/current"),
    ("Mobile Sessions (4004)", "curl -s -o /dev/null -w '%{http_code}' http://localhost:4004/api/mobile/sessions"),
    ("Mobile Speakers (4004)", "curl -s -o /dev/null -w '%{http_code}' http://localhost:4004/api/mobile/speakers"),
    ("Mobile Exhibitors (4004)", "curl -s -o /dev/null -w '%{http_code}' http://localhost:4004/api/mobile/exhibitors"),
    ("Operations Overview Protected (4004)", "curl -s -o /dev/null -w '%{http_code}' http://localhost:4004/api/event-operations/overview"),
    ("Sponsor Fulfillment Protected (4004)", "curl -s -o /dev/null -w '%{http_code}' http://localhost:4004/api/sponsor-fulfillment"),
    ("Post-Event Report Protected (4004)", "curl -s -o /dev/null -w '%{http_code}' http://localhost:4004/api/event-feedback/post-event-reports/executive"),
]

for label, cmd in curls:
    stdin, stdout, stderr = ssh.exec_command(cmd)
    code = stdout.read().decode().strip()
    print(f"{label}: HTTP {code}")

# Check container status
stdin, stdout, stderr = ssh.exec_command("cd ~/Projects/mintex-expo-portal && docker compose ps")
print("\nCONTAINER STATUS:")
print(stdout.read().decode())

ssh.close()

