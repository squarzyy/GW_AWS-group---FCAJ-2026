---
title: "Introduction"
date: 2026-12-11
weight: 1
chapter: false
pre: " <b> 5.1. </b> "
---

#### Workshop Overview

This workshop introduces the practical deployment of the **Pass Me Bro (P.M.B)** multiplayer game on Amazon Web Services (AWS).

The project uses a combination of AWS services to host the frontend, run the backend, deliver application content, and monitor system operations. The deployment is designed to support the real-time multiplayer functionality of P.M.B while keeping the architecture simple and suitable for the MVP scope.

The main AWS services used in this workshop include:

- **Amazon S3** – Stores the frontend application files.
- **Amazon CloudFront** – Delivers frontend content and routes API and Socket.IO requests to the backend.
- **Amazon EC2** – Runs the Node.js backend application.
- **AWS Identity and Access Management (IAM)** – Manages permissions for AWS resources.
- **AWS Systems Manager** – Provides secure access to the EC2 instance through Session Manager.
- **Amazon CloudWatch** – Monitors EC2 metrics and collects backend application logs.

The application also uses **MongoDB Atlas** as its external database service.

#### AWS Architecture Overview

The P.M.B deployment uses the AWS Region `ap-southeast-1` (Singapore).

The frontend application is built and uploaded to an Amazon S3 bucket. Amazon CloudFront uses this bucket as the frontend origin to deliver application content to users.

For backend communication, CloudFront forwards requests matching `/api/*` and `/socket.io/*` to the Amazon EC2 backend origin. The EC2 instance runs the Node.js application and communicates with MongoDB Atlas to manage application data and multiplayer sessions.

AWS Systems Manager Session Manager is used to access the EC2 instance without requiring direct SSH access. IAM controls the permissions required by the instance and its associated AWS services.

Amazon CloudWatch monitors EC2 performance metrics and collects backend logs through the CloudWatch Agent.

The following diagram illustrates the P.M.B deployment architecture:

<img width="3415" height="2099" alt="architecture" src="https://github.com/user-attachments/assets/1e861947-ed33-416a-96b4-65d2c30dc191" />
