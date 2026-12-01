---
title: "Blogs Posted"
date: 2026-12-01
weight: 3
chapter: false
pre: " <b> 3. </b> "
---

### [Blog 1 - XÂY DỰNG HỆ THỐNG WEB CÓ KHẢ NĂNG MỞ RỘNG VÀ TÍNH SẴN SÀNG CAO TRÊN AWS](3.1-Blog1/)
Bài viết tìm hiểu cách kết hợp các dịch vụ AWS cốt lõi để đáp ứng lưu lượng truy cập biến động, tự động điều chỉnh tài nguyên và hạn chế gián đoạn khi xảy ra sự cố trên nhiều Availability Zone. Nội dung bao gồm nền tảng mạng và tính toán (Amazon VPC, Subnets/AZ, Application Load Balancer, Amazon EC2, EC2 Auto Scaling), chuyển đổi dự phòng cơ sở dữ liệu với RDS Multi-AZ, giám sát bằng CloudWatch, kiểm soát truy cập/mạng qua IAM và Security Groups, các kịch bản sự cố và lưu ý chi phí.

### [Blog 2 - TỐI ƯU CHI PHÍ LƯU TRỮ AWS VỚI AMAZON S3 LIFECYCLE: KHI DỮ LIỆU CŨ VẪN LÀM TĂNG HÓA ĐƠN](3.2-Blog2/)
Bài viết phân tích cách tự động hóa quản lý đối tượng và tối ưu chi phí lưu trữ trên Amazon S3 khi tần suất truy cập dữ liệu giảm dần theo thời gian. Nội dung đề cập đến S3 Lifecycle Rules, chuyển đổi lớp lưu trữ (S3 Standard, Standard-IA, Glacier Flexible Retrieval), chính sách hết hạn dữ liệu, các yếu tố ảnh hưởng chi phí (phí truy xuất, thời gian lưu trữ tối thiểu, yêu cầu chuyển đổi, S3 Versioning) cùng các công cụ theo dõi như S3 Storage Lens, CloudWatch, Cost Explorer và S3 Intelligent-Tiering.

### [Blog 3 - KIỂM SOÁT TRUY CẬP AN TOÀN THEO NGUYÊN LÝ ÍT ĐẶC QUYỀN VỚI AWS IAM](3.3-Blog3/)
Bài viết giải thích cách áp dụng nguyên lý Least Privilege trong AWS IAM để giảm thiểu rủi ro bảo mật do cấp dư quyền. Thông qua các thực hành như dùng IAM Role thay vì Access Key cứng, quản lý quyền theo IAM Group, thu hẹp phạm vi Action/Resource/Condition trong policy, rà soát định kỳ quyền không sử dụng và bật MFA, hệ thống sẽ duy trì được khả năng kiểm soát quyền truy cập chặt chẽ cho người dùng và dịch vụ trên AWS.
