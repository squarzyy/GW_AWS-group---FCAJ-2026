
---
title: "Blog 1"
date: 2026-11-22
weight: 1
chapter: false
pre: " <b> 3.1. </b> "
---

# Blog 1: Optimizing AWS Storage Costs with Amazon S3 Lifecycle: When Old Data Still Increases the Bill

## 1. Article Introduction

The article examines methods for optimizing data storage costs on Amazon Web Services (AWS) through the Amazon S3 Lifecycle feature. This solution supports automated data lifecycle management and is particularly suitable for applications that continuously generate data whose access frequency decreases over time.

During Backend system operations, data such as Logs, reports, and backups may remain stored even when they are no longer frequently used. If all Objects are kept in S3 Standard, storage costs may increase as data accumulates.

Based on this issue, the article explores how S3 Lifecycle Rules can adjust storage methods according to Object age, while also considering costs, data retrieval capabilities, and retention policies.

## 2. Research Content

### 2.1. Data Lifecycle Management in Amazon S3

The first section introduces Amazon S3 Lifecycle and how the service automatically manages Objects through predefined rules.

Instead of manually moving or deleting data, administrators can configure Lifecycle Rules to transition Objects to suitable Storage Classes or apply Expiration when the data is no longer needed.

The components and storage classes studied include:

* Amazon S3 Bucket.
* S3 Standard.
* S3 Standard-IA.
* S3 Glacier Flexible Retrieval.
* S3 Lifecycle Rules.

An illustrative policy may keep newly created data in S3 Standard, transition it to Standard-IA after 30 days, move it to Glacier Flexible Retrieval after 90 days, and apply Expiration after 365 days.

Transition milestones are determined by the age of each Object. Applying these policies requires consideration of storage requirements, retrieval capabilities, and the limitations of each Storage Class.

![Data lifecycle management diagram using Amazon S3 Lifecycle](architecture2.png)

<p align="center"><em>Figure 2: Illustration of the data lifecycle management mechanism using Amazon S3 Lifecycle.</em></p>

### 2.2. Cost Optimization Through Storage Classes

The article further analyzes the differences between Storage Classes and the factors affecting total storage costs on Amazon S3.

Transitioning infrequently accessed data to Standard-IA or Glacier Flexible Retrieval can help reduce storage costs. However, choosing a Storage Class with a lower storage price does not necessarily mean that the total cost will always decrease.

Several factors to consider include:

* Storage Costs.
* Data Retrieval Fees.
* Lifecycle Transition Requests.
* Minimum Storage Duration.
* S3 Versioning.

For data that requires frequent access or fast responses, transitioning to long-term storage classes may not be appropriate.

Additionally, when S3 Versioning is enabled, older Object versions may continue consuming storage capacity unless separate management policies are configured.

### 2.3. Amazon S3 Lifecycle Applications and Monitoring

In Backend systems, S3 Lifecycle can be used to manage data groups with different access patterns and retention periods, such as Logs, Reports, and Backups.

Through Object Keys and Prefixes, administrators can organize data and define the scope of Lifecycle Rules without developing additional Lambda Functions or scheduled tasks to perform Storage Class transitions.

In addition to policy configuration, the article examines tools that support monitoring and evaluating resource utilization:

* Amazon S3 Storage Lens.
* Amazon CloudWatch.
* AWS Cost Explorer.
* S3 Intelligent-Tiering.

Monitoring and cost analysis tools help identify storage trends, resource usage, and changes in costs over time.

Therefore, Amazon S3 optimization should be based on data characteristics and actual requirements rather than simply choosing the Storage Class with the lowest price.

## 3. Knowledge Gained

Researching Amazon S3 Lifecycle helped clarify the relationship between data lifecycles, access frequency, and storage costs in Cloud Computing environments.

The article demonstrates that designing appropriate Lifecycle Rules can automate Object management and reduce manual operations during Backend system maintenance.

At the same time, factors such as data retrieval fees, minimum storage durations, S3 Versioning, and retention requirements must be evaluated before applying Object transition or deletion policies.

This knowledge contributes to developing more effective AWS resource management methods, particularly for applications that generate large amounts of data requiring long-term storage and access.

## 4. Published Article

The research article was shared with the AWS Study Group community as part of the First Cloud AI Journey (FCAJ) – Workforce Bootcamp 2026 program.

**Article link:** [View the Amazon S3 Lifecycle research article on AWS Study Group](https://www.facebook.com/groups/awsstudygroupfcj/posts/2339521420146150/)

**Topics:** Amazon S3, S3 Lifecycle, Storage Classes, Cloud Storage, and Cost Optimization.
