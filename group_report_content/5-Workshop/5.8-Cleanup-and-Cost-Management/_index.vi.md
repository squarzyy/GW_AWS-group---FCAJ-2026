---
title: "Cleanup and Cost Management"
date: 2024-01-01
weight: 8
chapter: false
pre: " <b> 5.8. </b> "
---

---
title: "Dọn dẹp tài nguyên và quản lý chi phí"
date: 2026-12-20
weight: 8
chapter: false
---

Phần này tập trung rà soát chi phí và tài nguyên AWS được sử dụng trong dự án P.M.B trước khi tiến hành cleanup. Mục tiêu là nắm được chi phí hạ tầng ước tính, kiểm tra ngân sách đã cấu hình, xác định các tài nguyên liên quan đến dự án và chuẩn bị quy trình dọn dẹp nhằm tránh phát sinh chi phí không cần thiết sau khi hoàn thành demo.

## 5.8.1 Theo dõi và quản lý chi phí AWS

Trước khi cleanup hạ tầng, AWS Billing và AWS Budgets được kiểm tra để đánh giá tình hình chi tiêu hiện tại và trạng thái ngân sách.

### Kiểm tra AWS Billing

AWS Billing Dashboard được sử dụng để kiểm tra chi phí ước tính trong tháng 12/2026. Tại thời điểm kiểm tra, tổng chi phí ước tính (Estimated grand total) hiển thị là USD 0.00, có xét đến gói sử dụng và credits hiện có của tài khoản.

![Tổng quan AWS Billing trước khi cleanup](/images/5-Workshop/5.8-Cleanup-and-Cost-Management/aws-cost-before-cleanup.png)

### Kiểm tra AWS Budget

Ngân sách `PMB-Monthly-Cost-Budget` được cấu hình với giới hạn USD 20.00 mỗi tháng. Dashboard hiển thị các thông tin:

- Chi phí thực tế: USD 0.00.
- Chi phí dự báo: USD 8.44.
- Ngân sách hàng tháng: USD 20.00.
- Trạng thái ngân sách: Healthy.
- Trạng thái cảnh báo: OK.

Chi phí dự báo là giá trị ước tính, không phải chi phí thực tế đã phát sinh.

![Tổng quan AWS Budget trước khi cleanup](/images/5-Workshop/5.8-Cleanup-and-Cost-Management/aws-budget-before-cleanup.png)

### Ước tính chi phí bằng AWS Pricing Calculator

AWS Pricing Calculator được sử dụng để ước tính chi phí hàng tháng của hạ tầng P.M.B MVP tại Region Asia Pacific (Singapore) (`ap-southeast-1`).

Bản workload estimate bao gồm năm dịch vụ AWS:

| Dịch vụ AWS | Chi phí ước tính/tháng |
|---|---:|
| Amazon EC2 | USD 11.17 |
| Amazon VPC | USD 3.65 |
| Amazon CloudFront | USD 0.13 |
| Amazon CloudWatch | USD 0.00 |
| Amazon S3 | USD 0.00 |
| **Tổng cộng** | **USD 14.95** |

Các giả định sử dụng trong bản dự toán:

- Một EC2 instance loại `t3.micro`, hoạt động 730 giờ mỗi tháng.
- Một ổ đĩa EBS General Purpose SSD (gp3) dung lượng 16 GB.
- Một địa chỉ Public IPv4 đang được sử dụng trong 730 giờ mỗi tháng.
- CloudFront truyền tải 1 GB dữ liệu và 5.000 HTTPS requests mỗi tháng.
- S3 lưu trữ 0.053 GB dữ liệu.
- CloudWatch sử dụng một lượng log ingestion nhỏ dựa trên dữ liệu quan sát được.

Các giá trị traffic của CloudFront là giả định minh họa, trong khi lượng log CloudWatch dựa trên dữ liệu quan sát được tại thời điểm kiểm tra. Bản dự toán được xuất dưới dạng CSV để lưu trữ và phục vụ việc đối chiếu chi phí.

File dự toán chi phí được xuất từ AWS Pricing Calculator:

[Tải xuống PMB AWS MVP Cost Estimate (CSV)](/files/5-Workshop/5.8-Cleanup-and-Cost-Management/PMB-AWS-MVP-Cost-Estimate.csv)

Đây là chi phí ước tính, không phải hóa đơn AWS thực tế. Chi phí thực tế có thể thay đổi tùy theo mức sử dụng tài nguyên, Free Tier, credits, discounts và các điều kiện tính giá khác.

## 5.8.2 Quản lý tài nguyên và Cleanup

Sau khi rà soát chi phí, các tài nguyên AWS liên quan đến dự án P.M.B được kiểm kê để chuẩn bị cho quá trình cleanup.

### Kiểm kê tài nguyên AWS

Danh sách tài nguyên được kiểm tra bao gồm:

- **Amazon EC2:** `PMB-Backend-Server`, chạy backend Node.js.
- **Amazon EBS:** Volume gp3 được gắn với EC2.
- **Elastic IP / Public IPv4:** Địa chỉ IP công khai của backend server.
- **Amazon S3:** Bucket lưu trữ frontend P.M.B.
- **Amazon CloudFront:** Distribution phân phối frontend và chuyển tiếp các request API, Socket.IO.
- **Amazon CloudWatch:** Log group phục vụ việc theo dõi hoạt động backend.
- **Amazon VPC:** VPC, subnet, route tables, Internet Gateway và Security Group của dự án.

Việc kiểm kê được thực hiện trước khi xóa nhằm xác định các mối liên hệ phụ thuộc và tránh xóa nhầm tài nguyên vẫn còn cần thiết.

![Danh sách tài nguyên AWS trước khi cleanup](/images/5-Workshop/5.8-Cleanup-and-Cost-Management/aws-resource-inventory.png)

### Quy trình Cleanup tài nguyên

Quy trình cleanup được xây dựng dựa trên kiến trúc thực tế của dự án:

1. Lưu lại các tệp dự án, thông tin cấu hình cần thiết và bằng chứng triển khai.
2. Terminate EC2 backend instance khi không còn cần sử dụng cho demo.
3. Release Elastic IP sau khi xác nhận không còn nhu cầu sử dụng.
4. Xóa toàn bộ object trong S3 bucket và xóa bucket sau khi đã lưu lại frontend cần thiết.
5. Disable và xóa CloudFront distribution sau khi các thay đổi triển khai cần thiết đã hoàn tất.
6. Kiểm tra và xóa các EBS volume, snapshot, Security Group và tài nguyên riêng của dự án không còn sử dụng.
7. Xóa CloudWatch log group riêng của dự án nếu không còn cần lưu trữ log.
8. Kiểm tra các tài nguyên phụ thuộc trong VPC trước khi xóa những thành phần networking riêng của dự án.

Các tài nguyên dùng chung hoặc do thành viên khác quản lý, bao gồm MongoDB Atlas, không được xóa khi chưa có sự cho phép.

![Quy trình cleanup tài nguyên AWS](/images/5-Workshop/5.8-Cleanup-and-Cost-Management/aws-cleanup-process.png)

### Xác minh sau Cleanup

Sau khi cleanup, các tài nguyên AWS còn lại cần được kiểm tra để xác nhận hạ tầng dự án đã được dọn dẹp đúng kế hoạch.

Các nội dung xác minh bao gồm trạng thái EC2 instance, Elastic IP, S3 bucket, CloudFront distribution, EBS volume, CloudWatch log group và những tài nguyên riêng khác của dự án.

AWS Billing cũng cần được kiểm tra lại sau cleanup vì dữ liệu thanh toán có thể cần thời gian để cập nhật các thay đổi tài nguyên.

![Xác minh cleanup tài nguyên AWS](/images/5-Workshop/5.8-Cleanup-and-Cost-Management/aws-cleanup-verification.png)

### Kết luận

Workshop này đã rà soát chi phí AWS, ngân sách được cấu hình và chi phí hạ tầng ước tính của dự án P.M.B. AWS Pricing Calculator đưa ra mức dự toán hàng tháng là USD 14.95 cho các dịch vụ MVP đã lựa chọn.

Việc kiểm kê tài nguyên và chuẩn bị quy trình cleanup giúp đảm bảo các tài nguyên không còn sử dụng có thể được xóa an toàn sau buổi demo, hạn chế phát sinh chi phí AWS không cần thiết.