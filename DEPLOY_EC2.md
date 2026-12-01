# EC2 deployment with GitHub Actions, Docker, and SSH

The workflow tests the backend, builds and pushes Docker images to Docker Hub, finds running EC2 instances tagged `Application=peopleboard`, and deploys to them over SSH. GitHub Actions authenticates to AWS with an IAM access key and logs in to EC2 using the EC2 key-pair private key stored as a GitHub secret. It does not modify security groups or ports.

This setup uses Ubuntu Server 24.04 LTS, an EC2 public IPv4 address, and Amazon RDS (PostgreSQL) for persistent database storage. No SSM, Parameter Store, or EC2 instance role is required for application deployment.

## 1. Prepare Docker Hub

Create these **public** Docker Hub repositories under your Docker Hub account:

- `peopleboard-backend`
- `peopleboard-frontend`

Create a Docker Hub access token with permission to push images. EC2 pulls these public images without Docker Hub credentials.

## 2. Create AWS credentials for GitHub Actions

Create a dedicated IAM user for deployment. Do not use root credentials or grant administrator permissions. Create an access key for the user and attach this policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "ec2:DescribeInstances",
      "Resource": "*"
    }
  ]
}
```

The access key is only shown at creation. Store it in GitHub as described below, rotate it periodically, and never commit or share it. The workflow only uses this key to find the running EC2 instance by its tag.

## 3. Add GitHub Actions variables and secrets

In your GitHub repository, open **Settings → Secrets and variables → Actions**.

Add these **repository variables**:

| Name | Value |
| --- | --- |
| `AWS_REGION` | AWS region for the EC2 instance, such as `ap-south-1` |
| `DOCKERHUB_USERNAME` | Your lowercase Docker Hub username |

Add these **repository secrets**:

| Name | Value |
| --- | --- |
| `AWS_ACCESS_KEY_ID` | Access key ID from the dedicated IAM user |
| `AWS_SECRET_ACCESS_KEY` | Matching secret access key |
| `DOCKERHUB_TOKEN` | Docker Hub access token |
| `EC2_SSH_PRIVATE_KEY` | Full contents of the EC2 key-pair private key file (`.pem`) |
| `APP_ENV_FILE` | Full production `.env` contents described below |

The workflow defaults the SSH user to `ubuntu`. `AWS_REGION` and `DOCKERHUB_USERNAME` must be repository variables (not values inside `APP_ENV_FILE`).

`APP_ENV_FILE` should include the production database settings and JWT secret. Use [.env.example](.env.example) as a template. Set `DB_HOST` to the private RDS endpoint, `DB_PORT=5432`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=true`, `JWT_SECRET` to a unique value of at least 32 characters, `CORS_ORIGIN` to the site's origin, and `FRONTEND_PORT=80`. Do not add quotes around the whole file or commit it. The workflow transfers it to `/opt/peopleboard/.env` with owner-only permissions.

## 4. Launch the EC2 instance

In the AWS Console, open **EC2 → Instances → Launch instances**:

1. Choose **Ubuntu Server 24.04 LTS**, 64-bit x86.
2. Select an instance size appropriate for the app (for a small test, `t3.small` is a starting point).
3. Create or select an EC2 key pair. Save its private `.pem` file; it cannot be downloaded again later. The private key must match the key pair selected for this instance.
4. Configure networking with a security group. Enable a public IPv4 address so a GitHub-hosted runner can reach the instance. Add the tag `Application=peopleboard`.
5. Launch the instance and wait until it is running and has a public IPv4 address.

You manage the security group. It must allow inbound SSH (TCP 22) from the GitHub runner for deployments, and inbound web traffic on port 80 for a smoke test or from an Application Load Balancer in production. Keep ports 5000 and 5432 closed to the internet. This workflow does not open or close any ports.

The GitHub-hosted runner needs to reach the EC2 public IP. GitHub-hosted runner IPs can change; avoid opening SSH to `0.0.0.0/0`. Use a self-hosted runner with a stable IP, or another restricted network arrangement that allows the GitHub runner to reach SSH. For a private-subnet instance, use a self-hosted runner with access to that VPC.

## 5. Prepare RDS

Use an RDS PostgreSQL database for persistent app data. In its security group, allow inbound TCP 5432 from the EC2 app security group. Do not allow database traffic from the public internet. Initialize the database by running `database/schema.sql` and `database/auth.sql` against the `employee_management` database. Apply `database/seed.sql` only if you want the sample employees.

## 6. Deploy

Push to `main` or `master`, or start **Build and deploy to EC2** from the GitHub Actions tab. The workflow runs backend tests, pushes both `latest` and commit-tagged Docker images, then finds all running EC2 instances tagged `Application=peopleboard`. It copies the Compose file, deployment script, and `.env` file over SSH, installs Docker Compose if needed, pulls the commit's images, and starts the containers. The workflow fails if it cannot connect or a deployment fails.

Check the app at `http://<EC2_PUBLIC_IP>/` for a temporary HTTP test, or use the ALB's HTTPS URL in production. For multiple tagged instances, use a load balancer and configure `CORS_ORIGIN` with its final website origin.

### Replacing an instance

Launch the replacement with the **same key pair**, security group, and `Application=peopleboard` tag. After it is running and SSH is ready, run the workflow manually from GitHub Actions. It discovers the replacement's current public IP, so you do not need to update the host address in GitHub. With this SSH-only approach, a newly launched instance does not receive the app until a workflow run is triggered.

If deployment fails because `peopleboard-backend` is unhealthy and `/api/ready` returns 503, the backend cannot run its PostgreSQL readiness query. The deployment script prints the recent backend logs in the Actions output; use the database connection error there to narrow down the cause. Check that `APP_ENV_FILE` has the correct `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`, and set `DB_SSL=true` for RDS. In particular, a PostgreSQL error saying `no pg_hba.conf entry ... no encryption` means the client connected without TLS; ensure `DB_SSL=true` is in the GitHub Actions `APP_ENV_FILE` secret, not just a local `.env` file. `.env.example` is configured for local development and has `DB_SSL=false`. Also verify that RDS is available and its security group allows inbound TCP 5432 from the EC2 app security group. Keep the readiness check enabled; marking the backend healthy without a working database would leave the app unable to serve database-backed requests.

For other deployment failures, check the EC2 public IP and tag, the key pair/private key match, the SSH security-group rule and network path, and Docker Hub repository visibility. App data remains on RDS, not in replaceable containers.
