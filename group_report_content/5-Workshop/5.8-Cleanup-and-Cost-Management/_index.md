---
title: "Cleanup and Cost Management"
date: 2024-01-01
weight: 8
chapter: false
pre: " <b> 5.8. </b> "
---

This section reviews the AWS costs and resources used by the P.M.B project before performing resource cleanup. The purpose is to understand the estimated infrastructure cost, review the configured budget, identify project-related resources, and prepare a cleanup process to avoid unnecessary AWS charges after the project demonstration.

## 5.8.1 AWS Cost Monitoring

Before cleaning up the infrastructure, the AWS Billing dashboard and AWS Budgets were reviewed to understand the current account spending and budget status.

### AWS Billing Review

The AWS Billing dashboard was used to review the estimated charges for December 2026. At the time of inspection, the estimated grand total was USD 0.00, with the account's available plan and credits taken into consideration.

![AWS billing overview before cleanup](/images/5-Workshop/5.8-Cleanup-and-Cost-Management/aws-cost-before-cleanup.png)

### AWS Budget Review

The `PMB-Monthly-Cost-Budget` budget was configured with a monthly limit of USD 20.00. The budget dashboard showed the following information:

- Actual spending: USD 0.00.
- Forecasted spending: USD 8.44.
- Monthly budget: USD 20.00.
- Budget health: Healthy.
- Alert status: OK.

The forecasted amount represents an estimate rather than actual spending.

![AWS budget overview before cleanup](/images/5-Workshop/5.8-Cleanup-and-Cost-Management/aws-budget-before-cleanup.png)

### AWS Pricing Calculator Estimate

AWS Pricing Calculator was used to estimate the monthly cost of the P.M.B MVP infrastructure in the Asia Pacific (Singapore) Region (`ap-southeast-1`).

The workload estimate included five AWS services:

| AWS Service | Estimated monthly cost |
|---|---:|
| Amazon EC2 | USD 11.17 |
| Amazon VPC | USD 3.65 |
| Amazon CloudFront | USD 0.13 |
| Amazon CloudWatch | USD 0.00 |
| Amazon S3 | USD 0.00 |
| **Total** | **USD 14.95** |

The estimate used the following assumptions:

- One Amazon EC2 `t3.micro` instance running 730 hours per month.
- One 16 GB General Purpose SSD (gp3) EBS volume.
- One in-use public IPv4 address for 730 hours per month.
- 1 GB of CloudFront data transfer and 5,000 HTTPS requests per month.
- 0.053 GB of S3 storage.
- A small CloudWatch log ingestion volume based on the observed metrics.

The CloudFront traffic values were illustrative assumptions, while the CloudWatch log volume was based on the observed data available during the review. The estimate was exported as a CSV file for cost documentation.

The cost estimate was exported as a CSV file for record-keeping and future cost comparison.

[Download PMB AWS MVP Cost Estimate (CSV)](/files/5-Workshop/5.8-Cleanup-and-Cost-Management/PMB-AWS-MVP-Cost-Estimate.csv)

The estimated amount is not an actual AWS bill. Actual charges may vary depending on resource usage, applicable free-tier benefits, credits, discounts, and other pricing conditions.

## 5.8.2 Resource Management and Cleanup

After reviewing the costs, the AWS resources associated with the P.M.B project were identified to prepare for cleanup.

### AWS Resource Inventory

The resource inventory included:

- **Amazon EC2:** `PMB-Backend-Server` running the Node.js backend.
- **Amazon EBS:** The gp3 volume attached to the EC2 instance.
- **Elastic IP / Public IPv4:** The public IP address associated with the backend server.
- **Amazon S3:** The bucket storing the P.M.B frontend.
- **Amazon CloudFront:** The distribution delivering the frontend and forwarding API and Socket.IO requests.
- **Amazon CloudWatch:** The backend log group used for monitoring.
- **Amazon VPC:** The project VPC, subnet, route tables, Internet Gateway, and Security Group.

The inventory was reviewed before deletion to identify dependencies and avoid removing resources that might still be required.

![AWS resource inventory before cleanup](/images/5-Workshop/5.8-Cleanup-and-Cost-Management/aws-resource-inventory.png)

### Resource Cleanup

The cleanup process was planned around the project architecture:

1. Preserve the necessary project files, configuration details, and deployment evidence.
2. Terminate the EC2 backend instance when the demonstration is no longer required.
3. Release the Elastic IP after confirming that it is no longer needed.
4. Empty and delete the S3 bucket after preserving the frontend files.
5. Disable and delete the CloudFront distribution after the required deployment changes have completed.
6. Review and remove unused EBS volumes, snapshots, Security Groups, and other project-specific resources.
7. Delete the project-specific CloudWatch log group if the logs are no longer needed.
8. Review VPC dependencies before removing project-specific networking resources.

Shared or externally managed resources, including MongoDB Atlas, must not be deleted without authorization.

![AWS resource cleanup process](/images/5-Workshop/5.8-Cleanup-and-Cost-Management/aws-cleanup-process.png)

### Cleanup Verification

After cleanup, the remaining AWS resources should be checked to confirm that the project infrastructure has been removed as intended.

The verification includes checking the EC2 instance state, Elastic IP allocation, S3 bucket, CloudFront distribution, EBS volumes, CloudWatch log groups, and other project-specific resources.

AWS Billing should also be reviewed again after the cleanup because billing information may take time to reflect resource changes.

![AWS cleanup verification](/images/5-Workshop/5.8-Cleanup-and-Cost-Management/aws-cleanup-verification.png)

### Conclusion

This workshop reviewed the AWS spending, configured budget, and estimated infrastructure costs of the P.M.B project. AWS Pricing Calculator provided an estimated monthly cost of USD 14.95 for the selected MVP services.

The resource inventory and cleanup process help ensure that unused project resources can be removed safely after the demonstration, reducing the possibility of unnecessary AWS charges.