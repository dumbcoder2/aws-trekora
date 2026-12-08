# Trekora – AWS ECS Fargate Deployment

A Dockerized trekking-booking web app (**Trekora**) deployed on **AWS ECS Fargate**, with the image stored in **Amazon ECR** and container logs shipped to **CloudWatch**. No servers to manage: AWS runs the container for you.

![Trekora landing page](docs/screenshots/01-local-landing-page.png)

---

## Tech Stack

| Area | Tool |
|---|---|
| Containerization | Docker |
| Image registry | Amazon ECR |
| Orchestration | Amazon ECS (Fargate launch type) |
| Access control | IAM (`ecsTaskExecutionRole`) |
| Logging / monitoring | Amazon CloudWatch |
| Region | `ap-south-1` (Mumbai) |

---

## About the App

Trekora lets visitors browse guided treks by region (Himalaya, Uttarakhand, Maharashtra), request a booking, and send an enquiry. The app listens on **port 3000** and exposes a `/health` endpoint.

| Himalaya | Uttarakhand | Maharashtra |
|---|---|---|
| ![Himalaya treks](docs/screenshots/02-local-treks-himalaya.png) | ![Uttarakhand treks](docs/screenshots/03-local-treks-uttarakhand.png) | ![Maharashtra treks](docs/screenshots/04-local-treks-maharashtra.png) |

| Booking form | Contact form |
|---|---|
| ![Booking form](docs/screenshots/05-booking-form.png) | ![Contact form](docs/screenshots/06-contact-form.png) |

---

## Architecture

```
 Developer machine            AWS (ap-south-1)
┌────────────────┐     ┌───────────────────────────────────────────────┐
│ docker build   │     │  ECR: trekora:v1                              │
│ docker push ───┼────▶│     │                                         │
└────────────────┘     │     ▼ (image pull)                            │
                       │  ECS Cluster: trekora-cluster                 │
                       │   └─ Service: trekora-service (1 task)        │
                       │       └─ Fargate Task (trekora-task:2)        │
                       │           └─ Container :3000 ──▶ Public IP    │
                       │                    │                          │
                       │                    ▼                          │
                       │      CloudWatch Logs: /ecs/trekora-task       │
                       └───────────────────────────────────────────────┘
```

---

## Deployment Steps

### 1. Build and test the Docker image locally

```bash
docker build -t trekora:v1 .
docker run -p 3000:3000 trekora:v1
```

Verified locally at `http://localhost:3000/health` before pushing anything to AWS.

![Local health check](docs/screenshots/07-local-health-check.png)

### 2. Create an ECR repository and push the image

```bash
aws ecr create-repository --repository-name trekora --region ap-south-1

aws ecr get-login-password --region ap-south-1 | \
  docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com

docker tag trekora:v1 <ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com/trekora:v1
docker push <ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com/trekora:v1
```

### 3. Create the ECS cluster (Fargate)

![ECS clusters list](docs/screenshots/10-ecs-cluster-list.png)

### 4. Configure the task definition

| Setting | Value |
|---|---|
| Family | `trekora-task` (revision 2) |
| Launch type | Fargate |
| OS / Architecture | Linux/X86_64 |
| Network mode | `awsvpc` |
| CPU / Memory | 0.25 vCPU / 0.5 GiB |
| Task execution role | `ecsTaskExecutionRole` |
| Container image | `<ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com/trekora:v1` |
| Port mapping | `3000:3000` (TCP) |
| Logging | `awslogs` → `/ecs/trekora-task` |

![Task definition](docs/screenshots/08-task-definition.png)

![Container port mapping](docs/screenshots/09-container-port-mapping.png)

### 5. Create the ECS service and configure networking

- Launch type: Fargate, desired tasks: 1
- Public IP assigned to the task
- Security group inbound rule allowing **TCP 3000**

![Cluster with active service](docs/screenshots/11-cluster-active-service.png)

![Service list](docs/screenshots/12-service-list.png)

### 6. Verify the service is running

The service reports **Active**, deployment status **Success**, and 1/1 tasks running.

![Service overview](docs/screenshots/13-service-overview.png)

![Running task and container details](docs/screenshots/14-running-task-container.png)

---

## Monitoring and Logging

Container stdout/stderr goes to the CloudWatch log group `/ecs/trekora-task`, with one log stream per task run.

![CloudWatch log group](docs/screenshots/15-cloudwatch-log-group.png)

![CloudWatch log streams](docs/screenshots/16-cloudwatch-log-streams.png)

ECS service metrics show the app is light on resources: CPU stays under ~5% and memory around ~2% of the task allocation.

![CPU and memory utilization](docs/screenshots/17-cpu-memory-metrics.png)

---

## Troubleshooting: Image Tag Mismatch

**Problem:** The first deployments failed because the task definition referenced an image tag that did not exist in ECR, so Fargate could not pull the image. This also explains the multiple log streams and the new task-definition revision.

**How it was found:** ECS service events and the stopped task's reason showed a pull failure (`CannotPullContainerError`).

**Fix:**
1. Confirmed the real tag in ECR (`trekora:v1`).
2. Created a new task definition revision (`trekora-task:2`) pointing at the correct image URI.
3. Updated the service to use the new revision and force a new deployment.

**Lesson:** Avoid `latest`, use explicit version tags, and double-check the full image URI (account ID, region, repo, tag) in the task definition.

---

## Live Deployment

The app was reachable on the task's public IP at port 3000.

![Live app running on Fargate](docs/screenshots/18-live-app-on-fargate.png)

![Live /health endpoint](docs/screenshots/19-live-health-endpoint.png)

```json
{"status":"ok","uptime":1171.819445537}
```

---

## Key Learnings

- How Docker images move from local build to ECR to a running Fargate task
- Difference between a **task definition** (the blueprint) and a **service** (keeps it running)
- Role of the **task execution role** in pulling images and writing logs
- Debugging deployments through ECS events and CloudWatch Logs
- Security groups and public IPs for exposing a container

## Future Improvements

- [ ] Application Load Balancer for a stable DNS name
- [ ] Custom domain and HTTPS (Route 53 + ACM)
- [ ] CI/CD with GitHub Actions (build, push to ECR, update service)
- [ ] Auto scaling on CPU/memory
- [ ] Secrets Manager / SSM Parameter Store for configuration
- [ ] Infrastructure as Code (Terraform or CloudFormation)

---

## Cleanup (avoid charges)

```bash
aws ecs update-service --cluster trekora-cluster --service trekora-service --desired-count 0
aws ecs delete-service --cluster trekora-cluster --service trekora-service --force
aws ecs delete-cluster --cluster trekora-cluster
```

Also delete the ECR repository and CloudWatch log group if no longer needed.
