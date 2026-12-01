---
title: "Blog 1"
date: 2026-11-22
weight: 1
chapter: false
pre: " <b> 3.1. </b> "
---

# BUILDING A SCALABLE AND HIGHLY AVAILABLE WEB SYSTEM ON AWS

When a new website first goes live, initial traffic may be modest. However, as the website grows or runs promotional campaigns, traffic can spike suddenly in a short period. If the entire website runs on a single server, the system can become overloaded when many users visit at the same time. More seriously, if the server encounters an issue, users may be unable to access the website until the server is recovered.

To address these challenges, AWS provides multiple services that can be combined to build a system with **Scalability** and **High Availability**. In this post, we explore how to apply AWS services to a hypothetical scenario: building a website with time-varying traffic that needs automatic resource adjustment and minimal disruption during failures.

### 1. AWS Services Used in the System

* **Amazon VPC – Building an Isolated Network Environment:** Amazon Virtual Private Cloud (Amazon VPC) lets you create an isolated virtual network on AWS to deploy website resources. Instead of placing all resources in a single undifferentiated environment, VPC helps organize the system into functional network segments:
  * Creates a dedicated network space for the website.
  * Segments resources using Subnets.
  * Controls traffic routing using Route Tables.
  * Connects to the Internet via an Internet Gateway when needed.
  * Serves as the networking foundation for services such as EC2, Load Balancer, and RDS.

* **Availability Zones and Subnets – Distributing Resources Across Locations:** An Availability Zone (AZ) is an isolated infrastructure location within an AWS Region. Deploying resources across multiple AZs reduces reliance on a single location. In this website architecture, two AZs can be used to distribute resources:
  * **Public Subnet:** Hosts the Application Load Balancer to receive incoming traffic from the Internet.
  * **Private Subnet:** Hosts the EC2 application instances and database to restrict direct access from the Internet.
  * *Example:* If one AZ experiences an issue, the system can continue serving users through active resources in the other AZ, provided the architecture is configured for redundancy.

* **Elastic Load Balancing – Distributing Incoming Traffic:** For websites using HTTP/HTTPS, an **Application Load Balancer (ALB)** is a strong fit instead of having all users connect directly to a single server:
  * Receives user traffic and distributes requests across healthy application servers (EC2 Instances).
  * Monitors server health through **Health Checks**.
  * Stops routing requests to instances identified as unhealthy.
  * *Example:* When many users visit the website simultaneously, the ALB distributes requests across multiple servers rather than funneling all traffic to a single machine.

* **Amazon EC2 – Providing Compute Servers for Applications:** Amazon Elastic Compute Cloud (Amazon EC2) provides virtual servers on AWS to deploy and run application code, backend components, and process requests from the ALB. Instead of relying on a single EC2 instance, the system can deploy multiple instances across different Availability Zones to provide configurable CPU, RAM, and storage while increasing redundancy.

* **Amazon EC2 Auto Scaling – Automatically Adjusting Server Capacity:** This service automatically scales the number of EC2 instances up or down based on demand, addressing fluctuating website traffic:
  * Increases EC2 capacity when processing demand rises and scales down when traffic drops to avoid wasting resources.
  * Automatically replaces unhealthy instances according to system configuration and scaling policies.
  * Distributes instances across multiple Availability Zones when properly configured.

* **Amazon RDS Multi-AZ – Enhancing Database High Availability:** Amazon Relational Database Service (Amazon RDS) is a managed relational database service on AWS for storing accounts, products, orders, and other essential data. **RDS Multi-AZ Deployment** provisions a standby database replica in another Availability Zone:
  * Automatically performs **Failover** to the standby DB instance when issues affect the primary DB instance.
  * Reduces database infrastructure management overhead.
  * *Note:* RDS Multi-AZ primarily provides high availability and disaster recovery rather than automatically scaling read throughput. If you need read scaling, consider **Read Replicas**.

* **Amazon CloudWatch – Monitoring and Observing the System:** CloudWatch monitors resources and applications to detect performance or operational issues early:
  * Tracks metrics such as EC2 CPU Utilization, load balancer metrics, and application/AWS logs.
  * Configures **Alarms** when metrics cross defined thresholds and supplies metrics to trigger Auto Scaling policies.

* **AWS IAM and Security Groups – Controlling Access:**
  * **AWS IAM:** Grants necessary permissions to AWS services and administrators.
  * **Security Groups:** Control inbound and outbound network traffic, allowing only required connections to EC2, ALB, and RDS while avoiding unnecessary open ports. For example, EC2 can be configured to accept application traffic only from the ALB's Security Group, and RDS can allow connections only from the EC2 Security Group so the database is not directly exposed to the Internet.

### 2. Proposed AWS Architecture Model

Using these services, we can design a website architecture spanning two Availability Zones within a single AWS Region with the following general flow:

1. Users access the website through a domain name.
2. The Application Load Balancer (in Public Subnets) receives requests and distributes traffic to EC2 instances.
3. EC2 instances run the application inside Private Subnets across multiple Availability Zones.
4. EC2 Auto Scaling monitors scaling conditions and adjusts server count as needed.
5. The application connects to Amazon RDS to read and write data.
6. RDS Multi-AZ maintains database standby redundancy.
7. Amazon CloudWatch monitors resource activity and supports alerting when issues occur.
8. IAM and Security Groups control access permissions and network traffic between components.

### 3. What Happens When Issues Occur?

* **Scenario 1 – Sudden Traffic Spike:** During a promotion or major event, CloudWatch collects operational metrics. When scaling thresholds are met, EC2 Auto Scaling launches additional instances and the ALB distributes traffic to the newly available servers without manual intervention.
* **Scenario 2 – An EC2 Instance Fails:** The ALB detects that an instance fails Health Checks and stops sending requests to it. Remaining healthy instances continue serving traffic while EC2 Auto Scaling launches a replacement instance per configuration.
* **Scenario 3 – An Availability Zone Fails:** The ALB stops routing to the affected AZ and continues directing traffic to the healthy AZ. EC2 Auto Scaling maintains or launches capacity in available zones, while RDS Multi-AZ fails over to the standby DB instance. *(Note: No architecture guarantees zero downtime; actual resilience depends on application design, configuration, and testing).*

### 4. Benefits and Implementation Considerations

**Key Benefits:**
* **Scalability:** Flexibly scales EC2 capacity up or down based on real demand.
* **High Availability:** Distributes resources across multiple Availability Zones to reduce single-point-of-failure risk.
* **Fault Recovery:** Automatically detects and replaces failing instances.
* **Monitoring & Security:** Provides visibility via CloudWatch and enforces access/network controls via IAM and Security Groups.

**Cost Considerations:**
* **EC2 & ALB:** Charged based on instance type, uptime, and usage/traffic.
* **EC2 Auto Scaling:** Auto Scaling itself has no separate fee, though additional EC2 instances launched incur standard compute charges.
* **RDS Multi-AZ:** Standby configurations cost more than equivalent Single-AZ deployments.
* **CloudWatch:** Certain custom metrics, logs, and alarms can incur additional costs.
* *Recommendation:* For small websites or test environments, start small, monitor real usage, and scale up as demand grows.

### Conclusion

Exploring this AWS web deployment model highlights that scalability and high availability come from combining multiple components coherently within an architecture rather than relying on a single service. When designing a system, it is essential to assess actual requirements first so you choose the right components and balance performance, reliability, and cost.

**References:**
1. AWS – Architecture: How AWS Pricing Works — <https://docs.aws.amazon.com/whitepapers/latest/how-aws-pricing-works/architecture.html>
2. AWS – What is Amazon EC2 Auto Scaling? — <https://docs.aws.amazon.com/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html>
3. AWS – Add an Availability Zone to an Auto Scaling Group — <https://docs.aws.amazon.com/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html>
4. AWS – Application Load Balancers — <https://docs.aws.amazon.com/elasticloadbalancing/latest/application/application-load-balancers.html>
5. AWS – Amazon RDS Multi-AZ Deployments — <https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html>
6. AWS – AWS Well-Architected Framework: Reliability Pillar — <https://docs.aws.amazon.com/wellarchitected/latest/framework/reliability.html>

**Images:**

<img width="526" height="508" alt="913503222_1638364997764888_4174495197343643396_n" src="https://github.com/user-attachments/assets/7c83bd9f-ca0e-48b3-a2f3-37a82eda998a" />


**Post link:**
<https://www.facebook.com/share/p/19zywjwky7/>
```[cite: 2]
