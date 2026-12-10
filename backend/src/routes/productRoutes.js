const router = require("express").Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const controller = require("../controllers/productController");

router.get("/", controller.list);
// Must be declared before "/:id" so "filters" is not treated as a product id.
router.get("/filters", controller.filters);
router.get("/:id", controller.getOne);
router.post("/", protect, authorize("admin"), controller.create);
router.patch("/:id", protect, authorize("admin"), controller.update);
router.delete("/:id", protect, authorize("admin"), controller.deactivate);

module.exports = router;
