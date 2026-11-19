import os
import time
import paramiko

SERVER_IP = '10.100.14.6'
SERVER_USER = 'server-mom'
SERVER_PASS = 'mom_server'
REMOTE_BASE = '/home/server-mom/Projects/mintex-expo-portal'

CHANGED_FILES = [
    # Core backend
    'backend/app.js',
    'backend/migrations/20261119200001-create-event-management-system.js',
    
    # Event Models
    'backend/models/event/event.js',
    'backend/models/event/eventDay.js',
    'backend/models/event/programCategory.js',
    'backend/models/event/eventVenue.js',
    'backend/models/event/speaker.js',
    'backend/models/event/eventProgram.js',
    'backend/models/event/programSpeaker.js',
    'backend/models/event/exhibitionArea.js',
    'backend/models/event/exhibitionSlot.js',
    'backend/models/event/companyExhibitionAllocation.js',
    'backend/models/event/companyExhibitionProfile.js',
    'backend/models/event/companyPromotedProduct.js',
    'backend/models/event/companyEventActivity.js',
    'backend/models/registration/registration.js',

    # Event Controllers
    'backend/controllers/event/eventEditionController.js',
    'backend/controllers/event/eventProgramController.js',
    'backend/controllers/event/speakerController.js',
    'backend/controllers/event/exhibitionController.js',
    'backend/controllers/event/companyShowcaseController.js',
    'backend/controllers/event/publicEventController.js',

    # Event Routers
    'backend/routers/event/eventEditionRoutes.js',
    'backend/routers/event/eventProgramRoutes.js',
    'backend/routers/event/speakerRoutes.js',
    'backend/routers/event/exhibitionRoutes.js',
    'backend/routers/event/companyShowcaseRoutes.js',
    'backend/routers/event/publicEventRoutes.js',

    # Scripts
    'backend/scripts/seedEventManagementData.js',
    'backend/scripts/testEventManagementE2E.js',

    # Frontend Redux & Config
    'frontend/src/redux/baseApi.ts',
    'frontend/src/redux/types/eventManagement.ts',
    'frontend/src/redux/api/eventManagementApi.ts',
    'frontend/src/lib/publicRoutes.ts',
    'frontend/src/navigation.config.ts',

    # Frontend Public Pages
    'frontend/src/app/[locale]/(public)/event/page.tsx',
    'frontend/src/app/[locale]/(public)/events/page.tsx',
    'frontend/src/app/[locale]/(public)/speakers/page.tsx',
    'frontend/src/app/[locale]/(public)/exhibitors/page.tsx',

    # Frontend Admin Pages
    'frontend/src/app/[locale]/(private)/event-management/events/page.tsx',
    'frontend/src/app/[locale]/(private)/event-management/programs/page.tsx',
    'frontend/src/app/[locale]/(private)/event-management/speakers/page.tsx',
    'frontend/src/app/[locale]/(private)/event-management/exhibition/page.tsx',
    'frontend/src/app/[locale]/(private)/event-management/companies/page.tsx',
    'frontend/src/app/[locale]/(private)/events/page.tsx',
    'frontend/src/app/[locale]/(private)/schedules/page.tsx',
]

def ensure_remote_dir(sftp, remote_dir):
    parts = remote_dir.strip('/').split('/')
    cur = ''
    for part in parts:
        cur += '/' + part
        try:
            sftp.stat(cur)
        except IOError:
            sftp.mkdir(cur)

def main():
    print(f"Connecting to {SERVER_USER}@{SERVER_IP}...")
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect(SERVER_IP, username=SERVER_USER, password=SERVER_PASS, timeout=30)

    sftp = ssh.open_sftp()

    print("\nUploading Event Management system files via SFTP...")
    for rel_path in CHANGED_FILES:
        local_path = os.path.normpath(os.path.join(os.getcwd(), rel_path))
        remote_path = f"{REMOTE_BASE}/{rel_path.replace(os.sep, '/')}"
        remote_dir = os.path.dirname(remote_path)
        
        ensure_remote_dir(sftp, remote_dir)
        print(f"  Uploading {rel_path} -> {remote_path}")
        sftp.put(local_path, remote_path)

    sftp.close()
    print("All files uploaded successfully.")

    # 1. Run database migration inside the running backend container
    print("\n[Step 1] Running database migration inside mintex-expo-backend container...")
    migrate_cmd = 'docker exec mintex-expo-backend npx sequelize-cli db:migrate'
    stdin, stdout, stderr = ssh.exec_command(migrate_cmd)
    print(stdout.read().decode('utf-8', errors='replace'))
    err = stderr.read().decode('utf-8', errors='replace')
    if err:
        print("[MIGRATE STDERR]", err)

    # 2. Rebuild backend and frontend Docker containers
    print("\n[Step 2] Rebuilding backend and frontend Docker containers...")
    build_cmd = f"cd {REMOTE_BASE} && docker compose build backend frontend"
    stdin, stdout, stderr = ssh.exec_command(build_cmd, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    # 3. Recreate containers
    print("\n[Step 3] Recreating backend and frontend containers...")
    up_cmd = f"cd {REMOTE_BASE} && docker compose up -d --force-recreate backend frontend"
    stdin, stdout, stderr = ssh.exec_command(up_cmd, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    # 4. Restart Nginx
    print("\n[Step 4] Restarting Nginx reverse proxy...")
    nginx_cmd = "docker restart mintex-expo-nginx"
    stdin, stdout, stderr = ssh.exec_command(nginx_cmd, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nWaiting 15 seconds for services to become healthy...")
    time.sleep(15)

    # 5. Execute seed & E2E tests inside newly rebuilt backend container
    print("\n[Step 5] Seeding Event Management data...")
    seed_cmd = 'docker exec mintex-expo-backend node scripts/seedEventManagementData.js'
    stdin, stdout, stderr = ssh.exec_command(seed_cmd)
    print(stdout.read().decode('utf-8', errors='replace'))
    err_seed = stderr.read().decode('utf-8', errors='replace')
    if err_seed:
        print("[SEED STDERR]", err_seed)

    print("\n[Step 6] Running Automated E2E Verification (testEventManagementE2E.js)...")
    test_cmd = 'docker exec mintex-expo-backend node scripts/testEventManagementE2E.js'
    stdin, stdout, stderr = ssh.exec_command(test_cmd)
    print(stdout.read().decode('utf-8', errors='replace'))
    err_test = stderr.read().decode('utf-8', errors='replace')
    if err_test:
        print("[TEST STDERR]", err_test)

    print("\nChecking container status:")
    ps_cmd = f"cd {REMOTE_BASE} && docker compose ps"
    stdin, stdout, stderr = ssh.exec_command(ps_cmd)
    print(stdout.read().decode('utf-8', errors='replace'))

    print("\n--- Verifying Live Endpoints ---")
    
    print("\n[1] Public Event Overview on Port 4004 (backend):")
    stdin, stdout, stderr = ssh.exec_command('curl -s http://127.0.0.1:4004/api/public/event-portal/overview')
    print(stdout.read().decode('utf-8', errors='replace')[:400])

    print("\n[2] Public Daily Programs on Port 4004 (backend):")
    stdin, stdout, stderr = ssh.exec_command('curl -s http://127.0.0.1:4004/api/public/event-portal/schedules')
    print(stdout.read().decode('utf-8', errors='replace')[:400])

    print("\n[3] Public Speakers Directory on Port 4004 (backend):")
    stdin, stdout, stderr = ssh.exec_command('curl -s http://127.0.0.1:4004/api/public/event-portal/speakers')
    print(stdout.read().decode('utf-8', errors='replace')[:400])

    print("\n[4] Public Exhibitors Directory on Port 4004 (backend):")
    stdin, stdout, stderr = ssh.exec_command('curl -s http://127.0.0.1:4004/api/public/event-portal/exhibitors')
    print(stdout.read().decode('utf-8', errors='replace')[:400])

    print("\n[5] Frontend Public Event Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/event')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[6] Frontend Public Speakers Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/speakers')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[7] Frontend Public Exhibitors Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/exhibitors')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[8] Frontend Admin Events Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/event-management/events')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[9] Frontend Admin Programs Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/event-management/programs')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[10] Frontend Admin Exhibition Spaces Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/event-management/exhibition')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    ssh.close()
    print("\nDeployment and live verification complete!")

if __name__ == '__main__':
    main()
