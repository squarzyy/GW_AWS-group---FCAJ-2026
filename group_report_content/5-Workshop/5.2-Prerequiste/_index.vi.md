---
title: "Chuẩn bị môi trường và tài nguyên"
date: 2026-12-11
weight: 2
chapter: false
pre: " <b> 5.2. </b> "
---

#### Tổng quan môi trường AWS

Trước khi triển khai ứng dụng P.M.B, cần chuẩn bị và kiểm tra môi trường AWS cùng các tài nguyên cần thiết.

Dự án sử dụng **Asia Pacific (Singapore) Region (`ap-southeast-1`)**. Các tài nguyên AWS được sử dụng để triển khai và vận hành ứng dụng bao gồm:

| **Tài nguyên AWS** | **Tên / Cấu hình** | **Mục đích sử dụng** |
| :--- | :--- | :--- |
| Amazon EC2 | `PMB-Backend-Server` | Vận hành backend Node.js và Socket.IO. |
| Amazon S3 | `pmb-frontend-2026-454069074835` | Lưu trữ các tệp ứng dụng frontend. |
| Amazon CloudFront | `E34HULIZ21T6DG` | Phân phối nội dung frontend và định tuyến yêu cầu API, Socket.IO đến backend. |
| IAM Role | `PMB-EC2-Role` | Cung cấp quyền truy cập các dịch vụ AWS cần thiết cho EC2. |
| Security Group | `PMB-EC2-SG` | Kiểm soát lưu lượng mạng vào và ra của EC2. |
| Amazon CloudWatch | `/pmb/backend` | Lưu trữ nhật ký backend và cung cấp dữ liệu giám sát. |
| MongoDB Atlas | Dịch vụ cơ sở dữ liệu bên ngoài | Lưu trữ dữ liệu ứng dụng và multiplayer. |

Các tài nguyên AWS đã được khởi tạo trong quá trình triển khai P.M.B. Vì vậy, phần này tập trung vào việc kiểm tra môi trường hiện có thay vì tạo thêm các tài nguyên trùng lặp.

<img width="1917" height="927" alt="region" src="https://github.com/user-attachments/assets/2623f2ad-3578-4d4b-ab26-412dfa455190" />

#### Tài khoản và công cụ

| **Yêu cầu** | **Chi tiết** |
| :--- | :--- |
| AWS Account | Tài khoản AWS cá nhân, Region triển khai: `ap-southeast-1` (Singapore). |
| AWS CLI | Phiên bản 2, được cấu hình với AWS identity có các quyền phù hợp để thao tác trong môi trường triển khai P.M.B. |
| AWS Management Console | Sử dụng để cấu hình và quản lý EC2, S3, CloudFront, IAM, Systems Manager và CloudWatch. |
| Node.js | Phiên bản 22.23.5, được sử dụng để vận hành backend Express và Socket.IO trên EC2. |
| npm | Sử dụng để cài đặt các thư viện Node.js và build ứng dụng frontend. |
| Git / GitHub | Sử dụng để quản lý và truy xuất mã nguồn P.M.B từ repository của dự án. |
| AWS Systems Manager | Sử dụng Session Manager để truy cập EC2 backend mà không cần SSH. |
| MongoDB Atlas | Dịch vụ cơ sở dữ liệu bên ngoài được backend sử dụng để lưu trữ dữ liệu ứng dụng và multiplayer. |
| Web Browser | Sử dụng để truy cập và kiểm thử ứng dụng P.M.B sau khi triển khai. |

#### Các quyền IAM cần thiết

AWS Identity and Access Management (IAM) được sử dụng để quản lý quyền truy cập vào các tài nguyên và dịch vụ AWS.

AWS identity được sử dụng trong quá trình triển khai cần có đủ quyền để kiểm tra và quản lý các tài nguyên thuộc hạ tầng P.M.B.

Policy dưới đây là một cấu hình tham khảo dành cho môi trường triển khai P.M.B. Policy bao gồm các quyền thường dùng như kiểm tra tài nguyên EC2, tải tệp frontend lên S3, tạo CloudFront invalidation, truy cập backend thông qua Systems Manager và xem nhật ký trên CloudWatch.

Có thể gắn policy này hoặc một policy tương đương với phạm vi quyền được giới hạn phù hợp vào IAM identity sử dụng cho quá trình triển khai, sau khi kiểm tra các thao tác thực tế cần thực hiện.

```json id="6nkxq2"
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

**Lưu ý:** Policy trên là cấu hình tham khảo theo hạ tầng P.M.B và có thể cần điều chỉnh tùy theo quy trình triển khai thực tế. Một số thao tác AWS, bao gồm truy vấn thông tin tài nguyên và sử dụng Systems Manager Session Manager, có thể yêu cầu quyền với phạm vi tài nguyên `*` hoặc các quyền bổ sung theo từng tài nguyên. Cần kiểm thử và giới hạn quyền ở mức phù hợp khi có thể. Policy này không cấp quyền tạo hoặc chỉnh sửa IAM Role.

**IAM Role dành cho EC2 Instance**

Ngoài IAM identity sử dụng trong quá trình triển khai, EC2 backend còn sử dụng một IAM Role riêng có tên `PMB-EC2-Role`. Role này cung cấp các quyền cần thiết cho ứng dụng đang chạy và môi trường giám sát.

Role được gắn các policy sau:

| **Policy** | **Mục đích sử dụng** |
| :--- | :--- |
| `AmazonSSMManagedInstanceCore` | Cho phép EC2 giao tiếp với AWS Systems Manager và hỗ trợ truy cập thông qua Session Manager. |
| `CloudWatchAgentServerPolicy` | Cho phép CloudWatch Agent gửi dữ liệu giám sát và nhật ký ứng dụng đến Amazon CloudWatch. |
| `PMB-Frontend-S3-Upload` | Cung cấp các quyền S3 cần thiết cho quy trình triển khai frontend đã cấu hình. |
| `PMB-Read-Backend-Logs` | Cung cấp quyền đọc log stream của backend P.M.B. |

Role này được gắn trực tiếp vào EC2 instance `PMB-Backend-Server`. Các quyền của role phục vụ hoạt động của instance và được quản lý riêng biệt với quyền của IAM identity sử dụng bởi người triển khai.

<img width="1917" height="927" alt="region" src="https://github.com/user-attachments/assets/2d7c595e-afb1-40ca-81c8-80e98b624b2a" />

#### Chuẩn bị môi trường phát triển cục bộ (Tùy chọn)

Mã nguồn P.M.B được quản lý thông qua GitHub. Để chuẩn bị môi trường phát triển cục bộ, trước tiên truy xuất repository của dự án:

```bash id="khbo7x"
git clone https://github.com/squarzyy/GW_AWS-group---FCAJ-2026.git
cd GW_AWS-group---FCAJ-2026
```

Cài đặt các thư viện cần thiết trong thư mục frontend và backend tương ứng theo cấu trúc `package.json` của từng phần:

```bash id="j1u4f2"
npm install
```

Đối với frontend, tạo bản build production bằng lệnh build đã được cấu hình trong dự án:

```bash id="r82737"
npm run build
```

Backend có thể được khởi chạy bằng npm script tương ứng cùng với các biến môi trường cần thiết.

**Lưu ý:** Môi trường phát triển cục bộ cần được cấu hình đầy đủ các biến môi trường. MongoDB Atlas connection string và những thông tin xác thực nhạy cảm khác phải được lưu trữ an toàn, không đưa vào Git repository.

#### Kiểm tra cấu hình AWS CLI

Trước khi thực hiện các thao tác với AWS, cần kiểm tra AWS CLI đã được cấu hình đúng AWS identity và Region triển khai hay chưa.

Kiểm tra AWS identity hiện tại:

```bash id="lryu79"
aws sts get-caller-identity
```

Kiểm tra Region mặc định đã cấu hình:

```bash id="0ht0se"
aws configure get region
```

Region mong đợi:

```text id="i17yuv"
ap-southeast-1
```

Kết quả trả về giúp xác nhận AWS identity và Region đang được sử dụng trước khi tiếp tục triển khai và quản lý tài nguyên.

**Lưu ý bảo mật:** Không đưa AWS Access Key, Secret Access Key, Session Token, mật khẩu cơ sở dữ liệu hoặc MongoDB connection string vào ảnh chụp màn hình và các tệp báo cáo.

Các phần tiếp theo sẽ trình bày cách triển khai backend trên Amazon EC2, lưu trữ frontend trên Amazon S3, cấu hình CloudFront và giám sát ứng dụng bằng Amazon CloudWatch.
