var express = require("express");
var router = express.Router();
const crypto = require('crypto');
const exceljs = require('exceljs');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

// Import các thành phần từ dự án của bạn
let userController = require("../controllers/users");
let cartModel = require('../schemas/carts');
let { uploadExcel } = require('../utils/uploadHandler');
let { sendPasswordMail } = require('../utils/mailHandler');
let { checkLogin, checkRole } = require('../utils/authHandler');

/**
 * API: Import User từ Excel
 * Đường dẫn: POST /users/import-excel
 */
router.post('/import-excel', uploadExcel.single('file'), async function (req, res) {
    if (!req.file) {
        return res.status(400).send({ message: "Vui lòng chọn file Excel" });
    }

    let filePath = path.join(__dirname, '../uploads', req.file.filename);
    let workBook = new exceljs.Workbook();
    let result = [];

    try {
        await workBook.xlsx.readFile(filePath);
        let workSheet = workBook.worksheets[0];

        // Duyệt từ dòng 2 để bỏ qua tiêu đề
        for (let index = 2; index <= workSheet.rowCount; index++) {
            let row = workSheet.getRow(index);
            
            // 1. Xử lý lấy giá trị Username (hỗ trợ cả ô có công thức)
            let usernameCell = row.getCell(1).value;
            let username = (usernameCell && typeof usernameCell === 'object') ? usernameCell.result : usernameCell;

            // 2. Xử lý lấy giá trị Email (hỗ trợ cả ô có công thức)
            let emailCell = row.getCell(2).value;
            let email = (emailCell && typeof emailCell === 'object') ? emailCell.result : emailCell;

            if (!username || !email) continue;

            // Đảm bảo là chuỗi văn bản sạch
            username = String(username).trim();
            email = String(email).trim();

            // 3. Tạo mật khẩu ngẫu nhiên 16 ký tự
            let randomPassword = crypto.randomBytes(8).toString('hex'); 
            
            try {
                /** * Đã loại bỏ Transaction (session) để tránh lỗi 
                 * "Transaction numbers are only allowed on a replica set member"
                 */
                
                // Tạo người dùng mới
                let newUser = await userController.CreateAnUser(
                    username,
                    randomPassword,
                    email,
                    '69a4f929f8d941f2dd234b88', // ID Role mặc định
                    "", "", false
                );

                // Tạo giỏ hàng tương ứng
                let newCart = new cartModel({
                    user: newUser._id
                });
                await newCart.save();

                // Gửi mật khẩu thô qua Mailtrap
                await sendPasswordMail(email, randomPassword);

                result.push({ email, status: "Success" });
            } catch (error) {
                result.push({ email, status: "Error", message: error.message });
            }
        }
    } catch (err) {
        return res.status(500).send({ message: "Lỗi hệ thống: " + err.message });
    } finally {
        // Luôn xóa file sau khi xử lý xong
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    }
    
    res.send(result);
});

// --- Các route cũ của bạn ---

// Lấy danh sách user (Yêu cầu Admin)
router.get("/", checkLogin, checkRole("ADMIN"), async function (req, res) {
  let result = await userController.getAllUser();
  res.send(result);
});

// Lấy user theo ID
router.get("/:id", checkLogin, checkRole("ADMIN", "MODERATOR"), async function (req, res) {
  try {
    let result = await userController.FindByID(req.params.id);
    if (result) {
      res.send(result);
    } else {
      res.status(404).send({ message: "id not found" });
    }
  } catch (error) {
    res.status(404).send({ message: "id not found" });
  }
});

module.exports = router;