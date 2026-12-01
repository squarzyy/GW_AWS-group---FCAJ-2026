---
title: "Blog 1"
date: 2026-11-22
weight: 1
chapter: false
pre: " <b> 3.1. </b> "
---

# XÂY DỰNG HỆ THỐNG WEB CÓ KHẢ NĂNG MỞ RỘNG VÀ TÍNH SẴN SÀNG CAO TRÊN AWS

Khi một website mới đi vào hoạt động, lượng người truy cập ban đầu có thể chưa lớn. Tuy nhiên, khi website phát triển hoặc tổ chức các chương trình khuyến mãi, lượng truy cập có thể tăng đột biến trong thời gian ngắn. Nếu toàn bộ website chỉ chạy trên một máy chủ duy nhất, hệ thống có thể gặp tình trạng quá tải khi có nhiều người truy cập cùng lúc. Nghiêm trọng hơn, nếu máy chủ gặp sự cố, người dùng có thể không truy cập được website cho đến khi máy chủ được khôi phục.

Để giải quyết những vấn đề này, AWS cung cấp nhiều dịch vụ có thể kết hợp nhằm xây dựng hệ thống có **khả năng mở rộng (Scalability)** và **tính sẵn sàng cao (High Availability)**. Trong bài viết này, mình sẽ tìm hiểu cách áp dụng các dịch vụ AWS vào một tình huống giả định: xây dựng website có lượng truy cập thay đổi theo thời điểm, cần tự động điều chỉnh tài nguyên và hạn chế gián đoạn khi xảy ra sự cố.

### 1. Các dịch vụ AWS được sử dụng trong hệ thống

* **Amazon VPC – Xây dựng môi trường mạng riêng:** Amazon Virtual Private Cloud (Amazon VPC) cho phép tạo một môi trường mạng riêng trên AWS để triển khai các tài nguyên của website. Thay vì đặt tất cả tài nguyên trong cùng một môi trường không có sự phân chia rõ ràng, VPC giúp tổ chức hệ thống thành các khu vực mạng phù hợp với từng chức năng:
  * Tạo không gian mạng riêng cho website.
  * Phân chia tài nguyên thông qua các Subnet.
  * Kiểm soát đường đi của lưu lượng bằng Route Table.
  * Kết nối Internet thông qua Internet Gateway khi cần thiết.
  * Là nền tảng mạng để triển khai các dịch vụ khác như EC2, Load Balancer và RDS.

* **Availability Zones và Subnets – Phân bố tài nguyên trên nhiều khu vực:** Availability Zone (AZ) là các khu vực hạ tầng được cô lập trong cùng một AWS Region. Việc triển khai tài nguyên trên nhiều AZ giúp hạn chế phụ thuộc vào một khu vực duy nhất. Trong kiến trúc website, có thể sử dụng hai AZ để phân bố các tài nguyên:
  * **Public Subnet:** Đặt Application Load Balancer để tiếp nhận lưu lượng từ Internet.
  * **Private Subnet:** Đặt các EC2 chạy ứng dụng và cơ sở dữ liệu nhằm hạn chế việc truy cập trực tiếp từ Internet.
  * *Ví dụ:* Nếu một AZ gặp sự cố, hệ thống vẫn có thể tiếp tục phục vụ người dùng thông qua tài nguyên đang hoạt động ở AZ còn lại (với điều kiện kiến trúc đã được cấu hình dự phòng phù hợp).

* **Elastic Load Balancing – Phân phối lưu lượng truy cập:** Đối với website sử dụng giao thức HTTP/HTTPS, **Application Load Balancer (ALB)** là một lựa chọn phù hợp để thay thế việc để tất cả người dùng truy cập trực tiếp vào một máy chủ:
  * Tiếp nhận lưu lượng truy cập từ người dùng và phân phối yêu cầu đến các máy chủ ứng dụng (EC2 Instance) đang hoạt động.
  * Kiểm tra tình trạng hoạt động của các máy chủ thông qua **Health Checks**.
  * Ngừng chuyển yêu cầu đến những máy chủ được xác định là không khỏe mạnh.
  * *Ví dụ:* Khi website có nhiều người truy cập cùng lúc, ALB sẽ phân phối yêu cầu đến nhiều máy chủ thay vì dồn toàn bộ lưu lượng vào một máy chủ duy nhất.

* **Amazon EC2 – Cung cấp máy chủ chạy ứng dụng:** Amazon Elastic Compute Cloud (Amazon EC2) cung cấp máy chủ ảo trên AWS để triển khai, chạy mã nguồn ứng dụng, các thành phần backend và xử lý yêu cầu từ ALB. Thay vì chỉ sử dụng một EC2 duy nhất, hệ thống có thể triển khai nhiều Instance trên các Availability Zone khác nhau để cung cấp tài nguyên CPU, RAM, lưu trữ theo cấu hình và tăng khả năng dự phòng.

* **Amazon EC2 Auto Scaling – Tự động điều chỉnh số lượng máy chủ:** Dịch vụ giúp tự động tăng hoặc giảm số lượng EC2 Instance theo nhu cầu sử dụng, giải quyết tình trạng lượng truy cập website thay đổi liên tục:
  * Tăng số lượng EC2 khi nhu cầu xử lý tăng cao và giảm số lượng khi lượng truy cập giảm để tránh lãng phí tài nguyên.
  * Tự động thay thế những Instance không hoạt động khỏe mạnh theo cấu hình và chính sách của hệ thống.
  * Phân bố Instance trên nhiều Availability Zone khi được cấu hình phù hợp.

* **Amazon RDS Multi-AZ – Tăng tính sẵn sàng cho cơ sở dữ liệu:** Amazon Relational Database Service (Amazon RDS) là dịch vụ cơ sở dữ liệu quan hệ được AWS quản lý để lưu trữ thông tin tài khoản, sản phẩm, đơn hàng... Tính năng **RDS Multi-AZ Deployment** cho phép triển khai cơ sở dữ liệu dự phòng tại một Availability Zone khác:
  * Tự động chuyển đổi dự phòng (**Failover**) sang DB Instance dự phòng khi xảy ra sự cố ảnh hưởng đến DB Instance chính.
  * Giảm công việc quản lý hạ tầng cơ sở dữ liệu.
  * *Lưu ý:* RDS Multi-AZ chủ yếu phục vụ tính sẵn sàng và khả năng khôi phục, không mặc định tự động tăng khả năng đọc dữ liệu. Nếu cần mở rộng khả năng đọc, có thể nghiên cứu thêm **Read Replicas**.

* **Amazon CloudWatch – Giám sát và theo dõi hệ thống:** Dịch vụ giám sát tài nguyên và ứng dụng để phát hiện sớm các vấn đề về hiệu suất:
  * Theo dõi các chỉ số như CPU Utilization của EC2, chỉ số hoạt động của Load Balancer và ghi nhận log từ ứng dụng.
  * Thiết lập **Alarm** khi các chỉ số vượt ngưỡng xác định, đồng thời cung cấp metric làm điều kiện kích hoạt chính sách cho Auto Scaling.

* **AWS IAM và Security Groups – Kiểm soát quyền truy cập:**
  * **AWS IAM:** Cấp quyền truy cập cần thiết cho các dịch vụ và người quản trị.
  * **Security Groups:** Kiểm soát lưu lượng mạng vào và ra, chỉ cho phép những kết nối cần thiết đến EC2, ALB và RDS, hạn chế mở các cổng mạng không cần thiết. Ví dụ: cấu hình EC2 chỉ nhận lưu lượng từ Security Group của ALB, và RDS chỉ cho phép kết nối từ Security Group của EC2 để cơ sở dữ liệu không mở truy cập trực tiếp từ Internet.

### 2. Mô hình kiến trúc AWS đề xuất

Từ các dịch vụ trên, có thể xây dựng kiến trúc website sử dụng hai Availability Zones trong cùng một AWS Region với luồng hoạt động tổng quát như sau:

1. Người dùng truy cập website thông qua tên miền.
2. Application Load Balancer (trong Public Subnets) tiếp nhận yêu cầu và phân phối lưu lượng đến các EC2 Instance.
3. Các EC2 Instance chạy ứng dụng trong Private Subnets thuộc nhiều Availability Zones.
4. EC2 Auto Scaling theo dõi các điều kiện Scaling và điều chỉnh số lượng máy chủ khi cần thiết.
5. Ứng dụng kết nối đến Amazon RDS để đọc và ghi dữ liệu.
6. RDS Multi-AZ duy trì cơ chế dự phòng cho cơ sở dữ liệu.
7. Amazon CloudWatch theo dõi hoạt động của các tài nguyên và hỗ trợ cảnh báo khi có vấn đề.
8. IAM và Security Groups kiểm soát quyền truy cập cũng như lưu lượng mạng giữa các thành phần.

### 3. Điều gì xảy ra khi hệ thống gặp sự cố?

* **Tình huống 1 – Lượng truy cập website tăng đột biến:** Khi có chương trình khuyến mãi hoặc sự kiện lớn, CloudWatch thu thập các chỉ số hoạt động. Khi điều kiện Scaling được đáp ứng, EC2 Auto Scaling tự động khởi chạy thêm Instance và ALB sẽ phân phối lưu lượng đến các máy chủ mới này mà không cần quản trị viên thao tác thủ công.
* **Tình huống 2 – Một EC2 Instance gặp sự cố:** ALB phát hiện máy chủ không vượt qua Health Check và lập tức ngừng gửi yêu cầu đến máy chủ đó. Các máy chủ còn lại tiếp tục xử lý lưu lượng, đồng thời EC2 Auto Scaling khởi chạy Instance thay thế theo cấu hình.
* **Tình huống 3 – Một Availability Zone gặp sự cố:** ALB ngừng định tuyến tới AZ bị ảnh hưởng và tiếp tục phân phối lưu lượng đến AZ còn hoạt động. EC2 Auto Scaling duy trì hoặc khởi chạy thêm Instance tại khu vực khả dụng, trong khi RDS Multi-AZ thực hiện Failover sang DB Instance dự phòng. *(Lưu ý: Không có kiến trúc nào đảm bảo gián đoạn bằng 0 tuyệt đối; khả năng phục hồi thực tế còn phụ thuộc vào cấu hình ứng dụng và quá trình kiểm thử).*

### 4. Lợi ích và những lưu ý khi triển khai

**Lợi ích chính:**
* **Scalability:** Linh hoạt tăng hoặc giảm số lượng EC2 theo nhu cầu thực tế.
* **High Availability:** Phân bố tài nguyên trên nhiều Availability Zones để giảm phụ thuộc vào một điểm lỗi duy nhất.
* **Fault Recovery:** Tự động phát hiện và thay thế các máy chủ gặp sự cố.
* **Monitoring & Security:** Giám sát toàn diện qua CloudWatch và kiểm soát chặt chẽ bằng IAM, Security Groups.

**Những lưu ý về chi phí:**
* **EC2 & ALB:** Tính phí theo loại Instance, thời gian hoạt động và mức sử dụng lưu lượng.
* **EC2 Auto Scaling:** Bản thân tính năng không thu phí riêng, nhưng các EC2 Instance được khởi chạy thêm vẫn phát sinh chi phí.
* **RDS Multi-AZ:** Cấu hình dự phòng có chi phí cao hơn so với triển khai Single-AZ tương ứng.
* **CloudWatch:** Một số loại custom metrics, logs và alarms có thể phát sinh phí.
* *Khuyến nghị:* Đối với website nhỏ hoặc môi trường thử nghiệm, có thể bắt đầu từ quy mô nhỏ, theo dõi mức sử dụng và mở rộng dần khi nhu cầu thực tế tăng lên.

### Kết luận

Qua việc tìm hiểu mô hình triển khai website trên AWS, khả năng mở rộng và tính sẵn sàng cao không phụ thuộc vào một dịch vụ riêng lẻ mà là kết quả của việc kết hợp đồng bộ nhiều thành phần trong cùng một kiến trúc. Điều quan trọng khi thiết kế hệ thống là xác định đúng nhu cầu thực tế trước khi lựa chọn dịch vụ, nhằm cân bằng tối ưu giữa hiệu năng, độ ổn định và chi phí vận hành.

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
