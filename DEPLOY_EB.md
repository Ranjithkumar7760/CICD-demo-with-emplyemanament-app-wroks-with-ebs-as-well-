# Deploy Peopleboard to AWS Elastic Beanstalk with Docker Compose

This application runs as two Docker Compose services on Elastic Beanstalk: the frontend Nginx container publishes port 80 and proxies `/api` to the private backend container. PostgreSQL should run separately on Amazon RDS so database data survives application deployments.

## 1. Prerequisites

- An AWS account with permissions to create Elastic Beanstalk, EC2, RDS, security groups, and (for HTTPS) an Application Load Balancer and ACM certificate.
- Docker Desktop running locally, Python, and the EB CLI. On Windows, install the EB CLI with `py -m pip install --user awsebcli`, then open a new PowerShell window and verify `eb --version`.
- Choose one AWS Region for Elastic Beanstalk and RDS.

The repository includes `.ebignore`. It prevents local `.env`, Git metadata, dependencies, and build output from being uploaded. Do not remove it or upload `.env`.

## 2. Create the RDS database

In the AWS Console, create an Amazon RDS for PostgreSQL database in the same VPC and Region that you will use for Elastic Beanstalk. Create a database named `employee_management` (or record the name you choose). Keep public access disabled and enable backups. Use a strong database password and store it securely.

After the Elastic Beanstalk environment exists, allow inbound PostgreSQL TCP 5432 on the RDS security group with the Elastic Beanstalk EC2 instance security group as the source. Do not allow `0.0.0.0/0` on port 5432.

Initialize the tables once using the RDS Query Editor or a trusted machine with `psql`, running these files in order against the application database:

1. `database/schema.sql`
2. `database/auth.sql`
3. `database/seed.sql` (optional sample employees; skip this in production if you do not want sample records)

Use a database administrator for the schema setup if your application database user cannot create tables. The runtime user needs the privileges required to read/write the tables.

## 3. Create an Elastic Beanstalk environment

From the project directory, initialize the EB CLI and create a temporary sample environment. The sample gives you an environment to configure before deploying the real app, so the first app version starts with its required settings.

```powershell
eb init -p docker employee-management-system --region <AWS_REGION>
eb create peopleboard-test --sample --single
```

Replace `<AWS_REGION>` (for example, `us-east-1`). The sample environment is for a low-cost smoke test only. For production, create a load-balanced environment instead of using `--single`, select the same VPC as RDS, use private EC2 subnets with outbound access, and put the load balancer in public subnets. A load balancer and its associated resources incur additional charges.

Wait until the environment is created. In the Elastic Beanstalk console, open the environment and note its EC2 instance security group. Add that group as the source for the RDS security-group rule described above.

## 4. Set environment properties

In the Elastic Beanstalk console, open **Configuration** and edit **Updates, monitoring, and logging** (the **Software** settings). Add these environment properties. Do not put secret values in source files or command-line arguments.

| Name | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | `5000` |
| `DB_HOST` | Your RDS endpoint, without a port suffix |
| `DB_PORT` | `5432` |
| `DB_NAME` | Your RDS database name |
| `DB_USER` | The least-privilege application database user |
| `DB_PASSWORD` | The application database password |
| `DB_SSL` | `true` |
| `JWT_SECRET` | A randomly generated secret with at least 32 characters |
| `CORS_ORIGIN` | The exact site origin, such as `http://<environment-domain>` for initial testing or `https://people.example.com` after HTTPS setup |
| `FRONTEND_PORT` | `80` |

Generate a JWT secret locally, for example with `python -c "import secrets; print(secrets.token_hex(48))"`, and paste it directly into the console. Prefer Secrets Manager or Systems Manager Parameter Store references for production secrets where available. Save the settings and wait for the environment update to finish.

The Compose file passes Elastic Beanstalk environment properties into the backend using Compose variable interpolation. A local `.env` file is used by Docker Compose for local runs only; it is excluded from the deployment bundle. Do not upload `.env` or commit secrets.

## 5. Deploy the application

Back in PowerShell at the project directory, deploy the checked-out source:

```powershell
eb deploy
```

The EB CLI uses `.ebignore` to create the upload bundle, including uncommitted source files but excluding local secrets and generated files. Do not upload `.env` manually.

Check the deployment and open the site:

```powershell
eb status
eb health
eb open
```

The application should display the login page. Check `http://<environment-domain>/api/health` for `{"status":"ok"}`. The backend container's `/api/ready` check also verifies its database connection; if the frontend loads but API requests fail, inspect Elastic Beanstalk events and logs and verify RDS networking and credentials. Use only a temporary test account over HTTP; do not enter real user credentials until HTTPS is enabled.

Create the first administrator from `/signup`. Do not use sample accounts or seed data as production credentials.

## 6. Enable HTTPS for production

Use a load-balanced Elastic Beanstalk environment. Request or import an ACM certificate in the same Region as the load balancer, configure an HTTPS listener on port 443, and point your domain's DNS record to the load balancer. In the EC2 instance security group, allow web traffic from the load balancer security group; do not expose the instance directly. Update `CORS_ORIGIN` to the exact HTTPS origin and apply the configuration.

## 7. Deploy updates and troubleshoot

After changing application code, run `eb deploy` from the project directory. Keep the RDS database outside the application environment so deployments and instance replacement do not remove data.

Useful commands:

```powershell
eb events --follow
eb logs
eb status
```

- A failed or unhealthy backend usually means the RDS endpoint, security-group rule, database credentials, schema, or `JWT_SECRET` is missing or incorrect.
- A 502 response for `/api` means the frontend proxy cannot reach the backend container; inspect `eb logs` and the Compose deployment events.
- CORS errors mean `CORS_ORIGIN` does not exactly match the browser's site origin, including scheme and hostname.
- Direct requests to port 5000 are not required; only the frontend on port 80 is exposed.
- `eb terminate peopleboard-test` removes the test environment. It does not remove a separately created RDS database; review and delete billable resources explicitly when no longer needed.

## AWS references

- [Docker Compose quickstart for Elastic Beanstalk](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/docker-compose-quickstart.html)
- [Docker environment configuration and environment variables](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/create_deploy_docker.container.console.html)
- [EB CLI configuration and `.ebignore`](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/eb-cli3-configuration.html)
