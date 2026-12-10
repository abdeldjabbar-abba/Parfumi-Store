const router = require("express").Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const controller = require("../controllers/adminController");

router.use(protect, authorize("admin"));
router.get("/dashboard", controller.dashboard);
router.get("/users", controller.users);
router.get("/users/:id", controller.userDetail);
router.patch("/users/:id/status", controller.updateUserStatus);
router.get("/orders", controller.orders);
router.get("/products", controller.products);
router.get("/products/filters", controller.productFilters);
router.get("/products/:id", controller.product);
router.patch("/orders/:id/status", controller.updateOrder);
router.post("/admins", controller.createAdmin);

module.exports = router;
