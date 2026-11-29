# EC2 deployment with GitHub Actions, Docker, and SSH

The workflow tests the backend, builds and pushes Docker images to Docker Hub, finds running EC2 instances tagged `Application=peopleboard`, and deploys to them over SSH. GitHub Actions authenticates to AWS with an IAM access key and logs in to EC2 using the EC2 key-pair private key stored as a GitHub secret. The workflow temporarily allows SSH from its own public IP in the configured security group and removes that rule when deployment finishes.

This setup uses Ubuntu Server 24.04 LTS, an EC2 public IPv4 address, and Amazon RDS (PostgreSQL) for persistent database storage. No SSM, Parameter Store, or EC2 instance role is required for application deployment.

## 1. Prepare Docker Hub

Create these **public** Docker Hub repositories under your Docker Hub account:

- `peopleboard-backend`
- `peopleboard-frontend`

Create a Docker Hub access token with permission to push images. EC2 pulls these public images without Docker Hub credentials.

## 2. Create AWS credentials for GitHub Actions

Create a dedicated IAM user for deployment. Do not use root credentials or grant administrator permissions. Create an access key for the user and attach an inline policy like this, replacing the region, AWS account ID, and security group ID:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "ec2:DescribeInstances",
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": "ec2:DescribeSecurityGroups",
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "ec2:AuthorizeSecurityGroupIngress",
        "ec2:RevokeSecurityGroupIngress"
      ],
      "Resource": "arn:aws:ec2:<REGION>:<ACCOUNT_ID>:security-group/<SECURITY_GROUP_ID>"
    }
  ]
}
```

The access key is only shown at creation. Store it in GitHub as described below, rotate it periodically, and never commit or share it. The policy lets the workflow find tagged instances and temporarily open SSH only on the app's security group.

## 3. Add GitHub Actions variables and secrets

In your GitHub repository, open **Settings → Secrets and variables → Actions**.

Add these **repository variables**:

| Name | Value |
| --- | --- |
| `AWS_REGION` | AWS region for the EC2 instance, such as `ap-south-1` |
| `DOCKERHUB_USERNAME` | Your lowercase Docker Hub username |
| `EC2_SECURITY_GROUP_ID` | Security group ID attached to the EC2 instance, such as `sg-0123456789abcdef0` |
| `EC2_SSH_USER` | `ubuntu` for Ubuntu Server |

Add these **repository secrets**:

| Name | Value |
| --- | --- |
| `AWS_ACCESS_KEY_ID` | Access key ID from the dedicated IAM user |
| `AWS_SECRET_ACCESS_KEY` | Matching secret access key |
| `DOCKERHUB_TOKEN` | Docker Hub access token |
| `EC2_SSH_PRIVATE_KEY` | Full contents of the EC2 key-pair private key file (`.pem`) |
| `APP_ENV_FILE` | Full production `.env` contents described below |

`APP_ENV_FILE` should include the production database settings and JWT secret. Use [.env.example](.env.example) as a template. Set `DB_HOST` to the private RDS endpoint, `DB_PORT=5432`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=true`, `JWT_SECRET` to a unique value of at least 32 characters, `CORS_ORIGIN` to the site's origin, and `FRONTEND_PORT=80`. Do not add quotes around the whole file or commit it. The workflow transfers it to `/opt/peopleboard/.env` with owner-only permissions.

## 4. Launch the EC2 instance

In the AWS Console, open **EC2 → Instances → Launch instances**:

1. Choose **Ubuntu Server 24.04 LTS**, 64-bit x86.
2. Select an instance size appropriate for the app (for a small test, `t3.small` is a starting point).
3. Create or select an EC2 key pair. Save its private `.pem` file; it cannot be downloaded again later. The private key must match the key pair selected for this instance.
4. Configure networking with a security group. Enable a public IPv4 address so a GitHub-hosted runner can reach the instance. Add the tag `Application=peopleboard`.
5. Set the GitHub variable `EC2_SECURITY_GROUP_ID` to this security group's ID.
6. Launch the instance and wait until it is running and has a public IPv4 address.

The workflow opens inbound TCP 22 only from the current GitHub runner's public IP for the deployment, then removes that rule. Do not add a permanent `0.0.0.0/0` SSH rule. Allow inbound web traffic on port 80 for a smoke test, or preferably allow it only from an Application Load Balancer. Keep ports 5000 and 5432 closed to the internet.

The GitHub-hosted runner needs to reach the EC2 public IP. For an EC2 instance in a private subnet, this setup requires a self-hosted runner with network access to that VPC instead.

## 5. Prepare RDS

Use an RDS PostgreSQL database for persistent app data. In its security group, allow inbound TCP 5432 from the EC2 app security group. Do not allow database traffic from the public internet. Initialize the database by running `database/schema.sql` and `database/auth.sql` against the `employee_management` database. Apply `database/seed.sql` only if you want the sample employees.

## 6. Deploy

Push to `main` or `master`, or start **Build and deploy to EC2** from the GitHub Actions tab. The workflow runs backend tests, pushes both `latest` and commit-tagged Docker images, then finds all running EC2 instances tagged `Application=peopleboard`. It copies the Compose file, deployment script, and `.env` file over SSH, installs Docker Compose if needed, pulls the commit's images, and starts the containers. The workflow fails if it cannot connect or a deployment fails.

Check the app at `http://<EC2_PUBLIC_IP>/` for a temporary HTTP test, or use the ALB's HTTPS URL in production. For multiple tagged instances, use a load balancer and configure `CORS_ORIGIN` with its final website origin.

### Replacing an instance

Launch the replacement with the **same key pair**, security group, and `Application=peopleboard` tag. After it is running and SSH is ready, run the workflow manually from GitHub Actions. It discovers the replacement's current public IP, so you do not need to update the host address in GitHub. With this SSH-only approach, a newly launched instance does not receive the app until a workflow run is triggered.

If deployment fails, check the workflow logs, the EC2 public IP and tag, the key pair/private key match, the security group ID and temporary SSH rule, Docker Hub repository visibility, and RDS connectivity. App data remains on RDS, not in replaceable containers.
