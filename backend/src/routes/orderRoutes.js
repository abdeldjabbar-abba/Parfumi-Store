const router = require("express").Router();
const { protect } = require("../middleware/authMiddleware");
const controller = require("../controllers/orderController");

router.use(protect);
router.post("/", controller.checkout);
router.get("/", controller.listMine);
router.get("/:id", controller.getMine);
router.patch("/:id/cancel", controller.cancel);
router.patch("/:id/confirm-delivery", controller.confirmDelivery);

module.exports = router;
