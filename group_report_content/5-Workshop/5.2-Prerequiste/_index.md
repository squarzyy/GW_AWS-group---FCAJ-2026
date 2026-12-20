---
title: "Environment and Resource Preparation"
date: 2026-12-11
weight: 2
chapter: false
pre: " <b> 5.2. </b> "
---

#### AWS Environment Overview

Before deploying the P.M.B application, the AWS environment and required resources must be prepared and verified.

The project uses **Asia Pacific (Singapore) Region (`ap-southeast-1`)**. The following AWS resources are used to host and operate the application:

| **AWS Resource** | **Name / Configuration** | **Purpose** |
| :--- | :--- | :--- |
| Amazon EC2 | `PMB-Backend-Server` | Runs the Node.js and Socket.IO backend. |
| Amazon S3 | `pmb-frontend-2026-454069074835` | Stores the frontend application files. |
| Amazon CloudFront | `E34HULIZ21T6DG` | Distributes frontend content and routes API and Socket.IO requests to the backend. |
| IAM Role | `PMB-EC2-Role` | Provides the EC2 instance with permissions to access required AWS services. |
| Security Group | `PMB-EC2-SG` | Controls inbound and outbound network traffic for the EC2 instance. |
| Amazon CloudWatch | `/pmb/backend` | Stores backend application logs and provides monitoring data. |
| MongoDB Atlas | External database service | Stores application and multiplayer data. |

The AWS resources have already been provisioned for the P.M.B project. Therefore, this section focuses on verifying the existing environment rather than creating duplicate resources.

<img width="1917" height="927" alt="region" src="https://github.com/user-attachments/assets/15bf3c4a-12b0-40e9-8ad0-ef9f98ed51b7" />

#### Account & Tools

| **Requirement** | **Detail** |
| :--- | :--- |
| AWS Account | Personal AWS account, deployment region: `ap-southeast-1` (Singapore). |
| AWS CLI | Version 2, configured with an AWS identity that has the appropriate permissions for the P.M.B deployment environment. |
| AWS Management Console | Used to configure and manage EC2, S3, CloudFront, IAM, Systems Manager, and CloudWatch. |
| Node.js | v22.23.5, used to run the Express and Socket.IO backend on the EC2 instance. |
| npm | Used to install Node.js dependencies and build the frontend application. |
| Git / GitHub | Used to manage and retrieve the P.M.B source code from the project repository. |
| AWS Systems Manager | Session Manager is used to access the EC2 backend instance without requiring SSH access. |
| MongoDB Atlas | External database service used by the backend to store application and multiplayer data. |
| Web Browser | Used to access and test the deployed P.M.B application. |

#### Required IAM Permissions

The IAM identity used for deployment must have sufficient permissions to inspect and manage the AWS resources required by the P.M.B infrastructure.

The following policy is an example of a deployment policy tailored to the services used by P.M.B. It covers common operations such as inspecting EC2 resources, uploading frontend files to S3, creating CloudFront invalidations, accessing the backend through Systems Manager, and viewing CloudWatch logs.

Attach this policy, or an equivalent policy with appropriately scoped permissions, to the IAM identity used for deployment after reviewing the required operations.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "EC2Management",
      "Effect": "Allow",
      "Action": [
        "ec2:DescribeInstances",
        "ec2:DescribeInstanceStatus",
        "ec2:DescribeSecurityGroups",
        "ec2:DescribeNetworkInterfaces",
        "ec2:StartInstances",
        "ec2:StopInstances",
        "ec2:RebootInstances"
      ],
      "Resource": "*"
    },
    {
      "Sid": "FrontendS3Deployment",
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket",
        "s3:GetBucketLocation"
      ],
      "Resource": "arn:aws:s3:::pmb-frontend-2026-454069074835"
    },
    {
      "Sid": "FrontendS3ObjectManagement",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:AbortMultipartUpload",
        "s3:ListMultipartUploadParts"
      ],
      "Resource": "arn:aws:s3:::pmb-frontend-2026-454069074835/*"
    },
    {
      "Sid": "CloudFrontManagement",
      "Effect": "Allow",
      "Action": [
        "cloudfront:ListDistributions",
        "cloudfront:GetDistribution",
        "cloudfront:GetDistributionConfig",
        "cloudfront:CreateInvalidation",
        "cloudfront:GetInvalidation"
      ],
      "Resource": "*"
    },
    {
      "Sid": "IAMRoleInspection",
      "Effect": "Allow",
      "Action": [
        "iam:GetRole",
        "iam:ListAttachedRolePolicies",
        "iam:ListRolePolicies",
        "iam:GetRolePolicy"
      ],
      "Resource": "arn:aws:iam::*:role/PMB-EC2-Role"
    },
    {
      "Sid": "SystemsManagerSessionAccess",
      "Effect": "Allow",
      "Action": [
        "ssm:StartSession",
        "ssm:ResumeSession",
        "ssm:TerminateSession",
        "ssm:DescribeSessions",
        "ssm:DescribeInstanceInformation",
        "ssm:GetConnectionStatus"
      ],
      "Resource": "*"
    },
    {
      "Sid": "CloudWatchLogAccess",
      "Effect": "Allow",
      "Action": [
        "logs:DescribeLogGroups",
        "logs:DescribeLogStreams",
        "logs:GetLogEvents",
        "logs:FilterLogEvents"
      ],
      "Resource": "arn:aws:logs:ap-southeast-1:*:log-group:/pmb/backend:*"
    },
    {
      "Sid": "CloudWatchMetricsAccess",
      "Effect": "Allow",
      "Action": [
        "cloudwatch:ListMetrics",
        "cloudwatch:GetMetricData",
        "cloudwatch:GetMetricStatistics"
      ],
      "Resource": "*"
    },
    {
      "Sid": "VerifyAWSIdentity",
      "Effect": "Allow",
      "Action": [
        "sts:GetCallerIdentity"
      ],
      "Resource": "*"
    }
  ]
}
```

**Note:** This policy is a project-specific reference and may require adjustments depending on the actual deployment workflow. Some AWS operations, including resource discovery and Systems Manager session operations, require wildcard resource permissions or additional resource-specific permissions. The policy should be tested and narrowed wherever supported. It does not grant permission to create or modify IAM roles.

**EC2 Instance IAM Role**

In addition to the deployment identity, the P.M.B backend instance uses a separate IAM Role named `PMB-EC2-Role`. This role provides permissions required by the running application and its monitoring environment.

The role has the following attached policies:

| **Policy** | **Purpose** |
| :--- | :--- |
| `AmazonSSMManagedInstanceCore` | Allows the EC2 instance to communicate with AWS Systems Manager and support Session Manager access. |
| `CloudWatchAgentServerPolicy` | Allows CloudWatch Agent to publish monitoring data and application logs to Amazon CloudWatch. |
| `PMB-Frontend-S3-Upload` | Provides the S3 permissions required by the configured frontend deployment workflow. |
| `PMB-Read-Backend-Logs` | Provides read access to the designated P.M.B backend log stream. |

The role is attached to the `PMB-Backend-Server` instance. Its permissions are separate from the permissions assigned to the IAM identity used by the developer.

<img width="1917" height="931" alt="iam-role" src="https://github.com/user-attachments/assets/e3ef6391-4bc1-4889-8626-1f0733b5fc0a" />

#### Local Development Setup (Optional)

The P.M.B source code is managed through GitHub. To prepare a local development environment, clone the project repository:

```bash
git clone https://github.com/squarzyy/GW_AWS-group---FCAJ-2026.git
cd GW_AWS-group---FCAJ-2026
```

Install the dependencies in the relevant frontend and backend project directories according to their respective `package.json` files:

```bash
npm install
```

For the frontend, create a production build using the project's configured build command:

```bash
npm run build
```

The backend can be started using its configured npm script and the required environment variables.

**Note:** Local development requires the appropriate environment configuration. MongoDB Atlas connection strings and other sensitive credentials must be stored securely and must not be committed to the Git repository.

#### AWS CLI Configuration Verification

Before performing AWS operations, verify that the AWS CLI is configured with the intended AWS identity and deployment region.

Check the active AWS identity:

```bash
aws sts get-caller-identity
```

Check the configured default region:

```bash
aws configure get region
```

The expected region is:

```text
ap-southeast-1
```

The returned identity and region should be checked before proceeding with deployment and resource management.

**Security Note:** Do not include AWS Access Keys, Secret Access Keys, session tokens, database passwords, or MongoDB connection strings in screenshots or report files.

The following sections describe how to deploy the backend on Amazon EC2, host the frontend on Amazon S3, configure CloudFront, and monitor the application using Amazon CloudWatch.
