import paramiko
import os
import posixpath

SERVER_IP = "10.100.14.6"
SERVER_USER = "server-mom"
SERVER_PASS = "mom_server"
REMOTE_BASE = "/home/server-mom/Projects/mintex-expo-portal"
LOCAL_BASE = r"c:\Users\Amanuel Daniel\Desktop\MoM\projects\MintexExpo\mintex-expo-portal"

def sync_via_sftp():
    print(f"Connecting to {SERVER_IP} via SSH & SFTP...")
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect(SERVER_IP, username=SERVER_USER, password=SERVER_PASS, timeout=30)
    sftp = ssh.open_sftp()
    
    files_to_sync = [
        "backend/Dockerfile",
        "frontend/Dockerfile",
        "backend/middlewares/checkPermission.js",
        "backend/middlewares/rateLimiter.js",
        "backend/migrations/20261119300001-create-advanced-event-ecosystem.js",
        "backend/migrations/20261120100001-create-event-operations-fulfillment-and-feedback.js",
        "backend/models/event/registrationEventPass.js",
        "backend/models/event/sponsorBenefitFulfillment.js",
        "backend/models/event/eventFeedback.js",
        "backend/controllers/event/attendeeCheckInController.js",
        "backend/controllers/event/b2bMatchmakingController.js",
        "backend/controllers/event/eventOperationsController.js",
        "backend/controllers/event/sponsorFulfillmentController.js",
        "backend/controllers/event/eventFeedbackController.js",
        "backend/controllers/mobile/mobileEventController.js",
        "backend/routers/event/attendeeCheckInRoutes.js",
        "backend/routers/event/b2bMatchmakingRoutes.js",
        "backend/routers/event/eventAnalyticsRoutes.js",
        "backend/routers/event/eventOperationsRoutes.js",
        "backend/routers/event/sponsorFulfillmentRoutes.js",
        "backend/routers/event/eventFeedbackRoutes.js",
        "backend/routers/event/eventNotificationRoutes.js",
        "backend/routers/mobile/mobileEventRoutes.js",
        "backend/scripts/testAdvancedEventSystemE2E.js",
        "backend/app.js",
        "frontend/src/redux/types/eventManagement.ts",
        "frontend/src/redux/api/eventManagementApi.ts",
        "frontend/src/navigation.config.ts",
        "frontend/src/app/[locale]/(private)/event-management/operations/page.tsx",
        "frontend/src/app/[locale]/(private)/event-management/sponsorship-fulfillment/page.tsx",
        "frontend/src/app/[locale]/(private)/event-management/feedback/page.tsx",
        "frontend/src/app/[locale]/(private)/event-management/post-event-reports/page.tsx",
    ]
    
    for rel_path in files_to_sync:
        local_path = os.path.join(LOCAL_BASE, rel_path.replace("/", "\\"))
        remote_path = posixpath.join(REMOTE_BASE, rel_path)
        
        remote_dir = posixpath.dirname(remote_path)
        ssh.exec_command(f"mkdir -p '{remote_dir}'")
        
        if os.path.exists(local_path):
            print(f"Uploading: {rel_path} -> {remote_path}")
            sftp.put(local_path, remote_path)
        else:
            print(f"WARNING: Local path not found: {local_path}")
            
    sftp.close()
    
    # We build with DOCKER_BUILDKIT=0 to avoid external syntax provider resolution
    commands = [
        "cd ~/Projects/mintex-expo-portal && DOCKER_BUILDKIT=0 docker compose build backend",
        "cd ~/Projects/mintex-expo-portal && docker compose up -d backend",
        "sleep 10",
        "cd ~/Projects/mintex-expo-portal && docker compose ps",
        "cd ~/Projects/mintex-expo-portal && docker compose exec -T backend npx sequelize-cli db:migrate",
        "cd ~/Projects/mintex-expo-portal && docker compose exec -T backend node scripts/testAdvancedEventSystemE2E.js",
        "curl -s -o /dev/null -w 'Frontend (3004) Event Portal: %{http_code}\\n' http://localhost:3004/en/event-portal",
        "curl -s -o /dev/null -w 'Backend Health (4004): %{http_code}\\n' http://localhost:4004/api/public/event-portal/overview",
        "curl -s -o /dev/null -w 'Nginx Gateway (8084): %{http_code}\\n' http://localhost:8084/",
        "curl -s -o /dev/null -w 'Mobile Current Event (4004): %{http_code}\\n' http://localhost:4004/api/mobile/events/current",
        "curl -s -o /dev/null -w 'Mobile Speakers (4004): %{http_code}\\n' http://localhost:4004/api/mobile/speakers",
        "curl -s -o /dev/null -w 'Mobile Exhibitors (4004): %{http_code}\\n' http://localhost:4004/api/mobile/exhibitors"
    ]
    
    for cmd in commands:
        print(f"\n[RUNNING] {cmd}")
        stdin, stdout, stderr = ssh.exec_command(cmd, timeout=300)
        out = stdout.read().decode("utf-8", errors="replace")
        err = stderr.read().decode("utf-8", errors="replace")
        print("OUT:", out)
        if err:
            print("ERR:", err)
            
    ssh.close()
    print("\n[DIRECT SFTP SYNC & DEPLOYMENT COMPLETE]")

if __name__ == "__main__":
    sync_via_sftp()
