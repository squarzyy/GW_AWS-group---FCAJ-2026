---
title: "Configure CloudWatch Monitoring"
date: 2024-01-01
weight: 6
chapter: false
pre: " <b> 5.6. </b> "
---

Amazon CloudWatch is used to monitor the P.M.B backend running on Amazon EC2. It collects application logs and provides access to instance monitoring metrics, helping the team observe backend activity and identify potential issues during operation.

#### CloudWatch Agent Configuration

The Amazon CloudWatch Agent is installed and configured on the P.M.B EC2 instance to collect application logs from the `pmb-backend.service` systemd unit.

The agent uses the following configuration:

| Configuration | Value |
| :--- | :--- |
| Agent | Amazon CloudWatch Agent |
| EC2 instance | `PMB-Backend-Server` |
| AWS Region | `ap-southeast-1` |
| Log source | `pmb-backend.service` |
| Log group | `/pmb/backend` |
| Log stream | `{instance_id}` |
| Log retention | 7 days |

The EC2 instance uses the IAM role `PMB-EC2-Role`, which includes the `CloudWatchAgentServerPolicy` managed policy. This allows the CloudWatch Agent to publish monitoring data and logs to CloudWatch.

The agent collects logs from the systemd journal associated with `pmb-backend.service` and forwards them to the `/pmb/backend` log group.

![CloudWatch Agent service status](/images/5-Workshop/5.6-Configure-CloudWatch/cloudwatch-agent.png)

#### CloudWatch Logs

Amazon CloudWatch Logs stores the application logs collected from the P.M.B backend.

The log group `/pmb/backend` is configured with a retention period of 7 days. The log stream uses the EC2 instance ID to identify the source of the logs.

![CloudWatch Log Group configuration](/images/5-Workshop/5.6-Configure-CloudWatch/cloudwatch-log-group.png)

The collected logs include backend startup messages, room manager initialization, and multiplayer application events. These records help verify backend activity and support troubleshooting when unexpected behavior occurs.

![CloudWatch Backend Log Stream](/images/5-Workshop/5.6-Configure-CloudWatch/cloudwatch-log-stream.png)

#### EC2 Monitoring Metrics

Amazon CloudWatch also provides basic monitoring metrics for the P.M.B EC2 instance.

The metrics help observe the instance's resource utilization and operational status. They can be accessed through the EC2 instance monitoring section or the CloudWatch Metrics console.

![EC2 Basic Monitoring Metrics](/images/5-Workshop/5.6-Configure-CloudWatch/ec2-monitoring.png)

For the current MVP, basic EC2 monitoring is used without enabling Detailed Monitoring or creating additional dashboards and alarms.

With CloudWatch Logs and EC2 monitoring metrics, the team can inspect backend activity and monitor the instance without directly accessing the server for every log check.