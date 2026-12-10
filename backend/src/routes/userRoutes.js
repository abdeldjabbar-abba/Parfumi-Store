const router = require("express").Router();
const { protect } = require("../middleware/authMiddleware");
const controller = require("../controllers/userController");

router.use(protect);
router.get("/me", controller.getMe);
router.patch("/me", controller.updateMe);
router.patch("/me/password", controller.changePassword);
router.delete("/me", controller.deactivateMe);

module.exports = router;
