---
title: "Deploy Backend on Amazon EC2"
date: 2026-12-11
weight: 3
chapter: false
pre: " <b> 5.3. </b> "
---

#### EC2 Instance and Security Configuration

The P.M.B backend is deployed on Amazon EC2 using an **Amazon Linux 2023** instance in the `ap-southeast-1` (Singapore) Region.

The EC2 instance uses the following configuration:

| **Configuration** | **Value** |
| :--- | :--- |
| Instance Name | `PMB-Backend-Server` |
| Operating System | Amazon Linux 2023 |
| Instance Type | `t3.micro` |
| Instance ID | `i-02ebaeb050cc751d5` |
| VPC | `vpc-04603484b55c093e` |
| Subnet | `subnet-0b74253f8ca3cd1e9` |
| Security Group | `PMB-EC2-SG` |
| IAM Role | `PMB-EC2-Role` |
| Backend Port | `3000` |

The instance is associated with the IAM Role `PMB-EC2-Role`, which provides the permissions required for Systems Manager access and CloudWatch Agent operation.

<img width="1917" height="927" alt="ec2-instance" src="https://github.com/user-attachments/assets/aaceaaa2-8ef2-48c2-8a8b-f081a7ae64a3" />

**Security Group Configuration**

The security group `PMB-EC2-SG` controls network traffic to the backend instance. The inbound rule allows TCP traffic on port `3000` from the AWS-managed CloudFront origin-facing prefix list.

This configuration allows CloudFront to forward API and Socket.IO requests to the backend without exposing port `3000` to unrestricted public access.

The EC2 instance is accessed through **AWS Systems Manager Session Manager**, so an inbound SSH rule is not required for the normal administration workflow.

<img width="1917" height="932" alt="security-group" src="https://github.com/user-attachments/assets/e45c1494-c2cc-4843-afb9-dc5a0644f3d6" />

#### Backend Deployment and Service Configuration

The backend is implemented using Node.js, Express, and Socket.IO. It handles API requests and real-time multiplayer communication for the P.M.B application.

**1. Access the EC2 Instance**

Open the AWS Management Console and navigate to:

1. Amazon EC2 → Instances.
2. Select `PMB-Backend-Server`.
3. Choose **Connect**.
4. Open the **Session Manager** tab.
5. Select **Connect** to start a terminal session.

<img width="1917" height="928" alt="ssm-session-1" src="https://github.com/user-attachments/assets/817220dc-0443-4988-9378-97f0d790e5c3" />

<img width="1917" height="927" alt="ssm-session-2" src="https://github.com/user-attachments/assets/2b4885f7-45c0-4f2c-87cb-42cea135e971" />


**2. Verify the Backend Environment**

After connecting to the instance, check the installed Node.js and npm versions:

```bash
node --version
npm --version
```

The deployed backend uses Node.js version `22.23.5`.

The project source code is located at:

```bash
/home/ssm-user/pmb
```

Navigate to the project directory and inspect the backend source:

```bash
cd /home/ssm-user/pmb
ls
```

The backend entry point is:

```text
server/src/server.js
```

**3. Configure the Backend Environment**

The backend requires environment variables for its runtime configuration, including:

- `PORT` – Backend listening port, configured as `3000`.
- `NODE_ENV` – Runtime environment, configured as `production`.
- `MONGODB_URI` – MongoDB Atlas connection string.
- `MONGODB_DB` – Database name, configured as `pass_me_bro`.

The MongoDB Atlas connection string must be configured securely on the EC2 instance. Sensitive credentials should not be displayed in terminal screenshots or committed to the Git repository.

**4. Configure the Backend as a systemd Service**

The backend is managed by `systemd` through the service `pmb-backend.service`. This allows the application to run in the background and restart automatically when the service fails or the instance reboots.

The service uses the following execution command:

```ini
[Service]
ExecStart=/usr/bin/node /home/ssm-user/pmb/server/src/server.js
Restart=always
```

The service is configured to run the backend application using the installed Node.js runtime.

To inspect the service status:

```bash
sudo systemctl status pmb-backend.service
```

To restart the backend after applying configuration or code changes:

```bash
sudo systemctl restart pmb-backend.service
```

To enable automatic startup when the instance boots:

```bash
sudo systemctl enable pmb-backend.service
```
<img width="1917" height="226" alt="backend-service" src="https://github.com/user-attachments/assets/6d5e9ef2-9be5-408d-b554-8de3655a5ee9" />

#### Backend Verification

After starting the service, verify that the backend is running correctly.

**1. Check the systemd Service**

Run:

```bash
sudo systemctl status pmb-backend.service
```

The expected service state is `active (running)`.

**2. Check the Backend Health Endpoint**

Run the following command from the EC2 instance:

```bash
curl -i http://localhost:3000/api/health
```

The health endpoint should return a successful HTTP response when the backend is operating normally and its required dependencies are available.

**3. Verify the Backend Through CloudFront**

The backend is configured as an origin of the CloudFront distribution. API requests using the `/api/*` behavior are forwarded to the EC2 backend.

The deployed health endpoint can also be accessed through:

```text
https://d33idfqhytfp33.cloudfront.net/api/health
```

A successful response confirms that the request can reach the backend through the CloudFront distribution.

<img width="1917" height="316" alt="backend-health" src="https://github.com/user-attachments/assets/c687902e-39a7-4d20-aa9b-a373516f4af8" />

After completing these checks, the P.M.B backend is ready to receive application requests. The following sections describe how to host the frontend on Amazon S3 and configure Amazon CloudFront to connect the frontend with the backend.
