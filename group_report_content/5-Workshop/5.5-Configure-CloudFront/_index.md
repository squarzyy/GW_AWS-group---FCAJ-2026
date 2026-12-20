---
title: "Configure Amazon CloudFront"
date: 2026-12-11
weight: 5
chapter: false
pre: " <b> 5.5. </b> "
---

This section describes how Amazon CloudFront is configured to distribute the P.M.B frontend and route backend requests to the Amazon EC2 instance. CloudFront provides a single HTTPS endpoint for accessing the frontend, backend APIs, and real-time multiplayer communication.

#### CloudFront Distribution Configuration

The P.M.B application uses an Amazon CloudFront distribution named `PMB-Frontend-Distribution`.

The distribution uses the following configuration:

| Configuration | Value |
| :--- | :--- |
| Distribution ID | `E34HULIZ21T6DG` |
| Distribution domain name | `d33idfqhytfp33.cloudfront.net` |
| Price class | Use all edge locations (best performance) |
| Supported HTTP versions | HTTP/2, HTTP/1.1, HTTP/1.0 |
| Default root object | `index.html` |
| Billing | Pay-as-you-go |
| Standard logging | Off |
| Cookie logging | Off |

The default root object is configured as `index.html`, allowing users to access the frontend through the distribution domain. All behaviors use the `Redirect HTTP to HTTPS` viewer protocol policy to ensure that HTTP requests are redirected to HTTPS.

<img width="1917" height="930" alt="cloudfront-overview" src="https://github.com/user-attachments/assets/f25e5b5f-74a2-468a-9dd4-24f0a0dbc4c8" />

#### Origin Configuration

CloudFront uses two origins to retrieve content from the P.M.B infrastructure.

| Origin | Origin domain | Purpose |
| :--- | :--- | :--- |
| Amazon S3 | `pmb-frontend-2026-454069074835.s3.ap-southeast-1.amazonaws.com` | Stores and delivers static frontend files. |
| Amazon EC2 | `ec2-3-1-91-44.ap-southeast-1.compute.amazonaws.com` | Handles backend API requests and Socket.IO connections. |

The S3 origin uses Origin Access Control (OAC) with ID `EQL882UXFBEVA`. This allows CloudFront to access objects in the private S3 bucket without enabling public access.

The EC2 origin points to the P.M.B backend server, where the Node.js application runs on port `3000`.

No origin groups are configured. CloudFront selects the appropriate origin based on the incoming request path and its associated cache behavior.

<img width="1917" height="927" alt="cloudfront-origins" src="https://github.com/user-attachments/assets/a30c4bd4-5b09-4f88-a91f-4e240e105dfe" />

#### Cache Behaviors and Request Routing

CloudFront uses cache behaviors to determine which origin receives each incoming request and how the content is cached.

The P.M.B distribution has three cache behaviors:

| Precedence | Path pattern | Origin | Cache policy |
| :--- | :--- | :--- | :--- |
| 0 | `/api/*` | `PMB-Backend-EC2-Origin` | `Managed-CachingDisabled` |
| 1 | `/socket.io/*` | `PMB-Backend-EC2-Origin` | `Managed-CachingDisabled` |
| 2 | Default (`*`) | Amazon S3 origin | `Managed-CachingOptimized` |

All three behaviors use `Redirect HTTP to HTTPS` as their viewer protocol policy.

For `/api/*` and `/socket.io/*`, the `Managed-AllViewerExceptHostHeader` origin request policy is configured. This forwards viewer request information to the EC2 origin while excluding the original Host header. Caching is disabled for both behaviors to ensure that API and real-time communication requests are forwarded to the backend instead of being served from the CloudFront cache.

The default behavior routes all other requests to the S3 origin. It uses the `Managed-CachingOptimized` cache policy to improve the delivery of static frontend resources, such as JavaScript, CSS, and image files.

No response headers policies are configured for these behaviors.

<img width="1917" height="930" alt="cloudfront-behaviors" src="https://github.com/user-attachments/assets/6e889d46-8c41-462c-8cb4-3be4b56acfff" />

With this configuration, CloudFront provides a unified HTTPS entry point for the P.M.B application. Static frontend files are delivered from Amazon S3, while API and Socket.IO requests are forwarded to the backend running on Amazon EC2.
