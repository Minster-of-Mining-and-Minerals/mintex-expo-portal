import os
import time
import paramiko

SERVER_IP = '10.100.14.6'
SERVER_USER = 'server-mom'
SERVER_PASS = 'mom_server'
REMOTE_BASE = '/home/server-mom/Projects/mintex-expo-portal'

CHANGED_FILES = [
    'backend/app.js',
    'backend/controllers/registration/publicRegistrationController.js',
    'backend/controllers/sponsorship/publicSponsorshipController.js',
    'backend/controllers/sponsorship/sponsorshipLevelController.js',
    'backend/controllers/sponsorship/sponsorshipApplicationController.js',
    'backend/migrations/20261119100001-create-sponsorship-system.js',
    'backend/models/registration/registration.js',
    'backend/models/sponsorship/sponsorshipLevel.js',
    'backend/models/sponsorship/sponsorshipBenefit.js',
    'backend/models/sponsorship/sponsorshipPayment.js',
    'backend/routers/sponsorship/publicSponsorshipRoutes.js',
    'backend/routers/sponsorship/sponsorshipLevelRoutes.js',
    'backend/routers/sponsorship/sponsorshipApplicationRoutes.js',
    'backend/scripts/seedSponsorshipData.js',
    'backend/scripts/seedRegistrationData.js',
    'backend/scripts/testSponsorshipE2E.js',
    'frontend/src/app/[locale]/(private)/sponsorship/levels/page.tsx',
    'frontend/src/app/[locale]/(private)/sponsorship/applications/page.tsx',
    'frontend/src/app/[locale]/(public)/sponsor/page.tsx',
    'frontend/src/app/[locale]/(public)/sponsor-registration/page.tsx',
    'frontend/src/app/[locale]/(public)/register/page.tsx',
    'frontend/src/components/registration/DynamicFormRenderer.tsx',
    'frontend/src/lib/publicRoutes.ts',
    'frontend/src/navigation.config.ts',
    'frontend/src/redux/api/registrationApi.ts',
    'frontend/src/redux/api/sponsorshipApi.ts',
    'frontend/src/redux/baseApi.ts',
    'frontend/src/redux/types/sponsorship.ts',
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

    print("\nUploading new & changed sponsorship files via SFTP...")
    for rel_path in CHANGED_FILES:
        local_path = os.path.normpath(os.path.join(os.getcwd(), rel_path))
        remote_path = f"{REMOTE_BASE}/{rel_path.replace(os.sep, '/')}"
        remote_dir = os.path.dirname(remote_path)
        
        ensure_remote_dir(sftp, remote_dir)
        print(f"  Uploading {rel_path} -> {remote_path}")
        sftp.put(local_path, remote_path)

    sftp.close()
    print("All files uploaded successfully.")

    # Run database migration inside the running backend container
    print("\nRunning database migration inside mintex-expo-backend container...")
    migrate_cmd = 'docker exec mintex-expo-backend npx sequelize-cli db:migrate'
    stdin, stdout, stderr = ssh.exec_command(migrate_cmd)
    print(stdout.read().decode('utf-8', errors='replace'))
    err = stderr.read().decode('utf-8', errors='replace')
    if err:
        print("[MIGRATE STDERR]", err)

    # Run dynamic sponsorship seed & E2E tests
    print("\nExecuting testSponsorshipE2E.js inside mintex-expo-backend container...")
    test_cmd = 'docker exec mintex-expo-backend node scripts/testSponsorshipE2E.js'
    stdin, stdout, stderr = ssh.exec_command(test_cmd)
    print(stdout.read().decode('utf-8', errors='replace'))
    err_test = stderr.read().decode('utf-8', errors='replace')
    if err_test:
        print("[TEST STDERR]", err_test)

    # Rebuild containers
    print("\nRebuilding backend and frontend Docker containers...")
    build_cmd = f"cd {REMOTE_BASE} && docker compose build backend frontend"
    stdin, stdout, stderr = ssh.exec_command(build_cmd, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nRecreating backend and frontend containers...")
    up_cmd = f"cd {REMOTE_BASE} && docker compose up -d --force-recreate backend frontend"
    stdin, stdout, stderr = ssh.exec_command(up_cmd, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nRestarting Nginx to refresh reverse proxy routing...")
    nginx_cmd = "docker restart mintex-expo-nginx"
    stdin, stdout, stderr = ssh.exec_command(nginx_cmd, get_pty=True)
    for line in iter(stdout.readline, ""):
        print(line, end="")

    print("\nWaiting 15 seconds for services to become healthy...")
    time.sleep(15)

    print("\nChecking container status:")
    ps_cmd = f"cd {REMOTE_BASE} && docker compose ps"
    stdin, stdout, stderr = ssh.exec_command(ps_cmd)
    print(stdout.read().decode('utf-8', errors='replace'))

    print("\n--- Verifying Live Endpoints ---")
    
    print("\n[1] Public Sponsorship Levels Endpoint on Port 4004 (backend):")
    stdin, stdout, stderr = ssh.exec_command('curl -s http://127.0.0.1:4004/api/public/sponsorship/levels')
    print(stdout.read().decode('utf-8', errors='replace')[:400])

    print("\n[2] Public Sponsorship Gold Level Detail on Port 4004 (backend):")
    stdin, stdout, stderr = ssh.exec_command('curl -s http://127.0.0.1:4004/api/public/sponsorship/levels/gold')
    print(stdout.read().decode('utf-8', errors='replace')[:400])

    print("\n[3] Frontend Sponsorship Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/sponsor')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[4] Frontend Registration Page with Level Param on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/register?card=sponsor-registration&level=gold')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[5] Frontend Sponsorship Levels Admin Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/sponsorship/levels')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    print("\n[6] Frontend Sponsorship Applications Admin Page on Port 3004:")
    stdin, stdout, stderr = ssh.exec_command('curl -s -I http://127.0.0.1:3004/en/sponsorship/applications')
    print(stdout.read().decode('utf-8', errors='replace')[:300])

    ssh.close()
    print("\nDeployment and live verification complete!")

if __name__ == '__main__':
    main()
