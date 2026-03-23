const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 25,
    secure: false, 
    auth: {
        user: "274705b45b30c6", // Giữ nguyên thông tin từ file gốc
        pass: "5a93ec2a4f1bda",
    },
});

module.exports = {
    // Hàm gửi link reset password có sẵn
    sendMail: async function (to, url) {
        await transporter.sendMail({
            from: 'admin@heha.com',
            to: to,
            subject: "Reset Password email",
            html: "click vao <a href=" + url + ">day</a> de reset password",
        });
    },
    // Hàm mới: Gửi mật khẩu ngẫu nhiên cho User
    sendPasswordMail: async function (to, password) {
        await transporter.sendMail({
            from: 'admin@heha.com',
            to: to,
            subject: "Thông tin tài khoản mới",
            html: `<p>Chào bạn, tài khoản của bạn đã được khởi tạo.</p>
                   <p>Mật khẩu đăng nhập là: <strong>${password}</strong></p>`
        });
    }
}