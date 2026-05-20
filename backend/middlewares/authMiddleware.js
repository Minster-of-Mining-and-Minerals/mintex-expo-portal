const jwt = require("jsonwebtoken");
const db = require("../models");
const { collectPermissionKeysFromUser } = require("../utils/userPermissions");

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access token required",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch user with roles, permission groups, and their permissions
    const user = await db.User.findByPk(decoded.user_id, {
      attributes: { exclude: ["password"] },
      include: [
        {
          model: db.Role,
          as: "roles",
          through: { attributes: [] },
          include: [
            {
              model: db.RolePermission,
              as: "rolePermissions",
              include: [
                {
                  model: db.Permission,
                  as: "permission",
                  attributes: ["resource", "action", "is_active"],
                },
              ],
            },
          ],
        },
        {
          model: db.PermissionGroup,
          as: "permissionGroups",
          through: { attributes: [] },
          where: { is_active: true },
          required: false,
          include: [
            {
              model: db.Permission,
              as: "permissions",
              attributes: ["resource", "action", "is_active"],
              through: { attributes: [] },
            },
          ],
        },
        {
          model: db.Structure,
          as: "structure",
          attributes: ["structure_id", "name"],
        },
        {
          model: db.Department,
          as: "department",
          attributes: ["department_id", "name"],
          required: false,
        },
      ],
    });

    if (!user || !user.is_active) {
      return res.status(403).json({
        success: false,
        message: "User not found or inactive",
      });
    }

    const roles = user.roles.map((r) => r.name);
    const permissions = Array.from(collectPermissionKeysFromUser(user));

    req.user = {
      user_id: user.user_id,
      email: user.email,
      full_name: user.full_name,
      roles,
      permissions,
      structure_id: user.structure_id ?? user.structure?.structure_id ?? null,
      department_id: user.department_id ?? user.department?.department_id ?? null,
    };

    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return res.status(403).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

// Permission middleware
const checkPermission = (resource, action) => {
  return (req, res, next) => {
    const requiredPermission = `${resource.toLowerCase()}:${action.toLowerCase()}`;

    if (!req.user || !req.user.permissions) {
      return res.status(403).json({
        success: false,
        message: "Access denied: No permissions found",
      });
    }

    if (!req.user.permissions.includes(requiredPermission)) {
      return res.status(403).json({
        success: false,
        message: `Access denied: Required permission ${requiredPermission}`,
      });
    }

    next();
  };
};

// Role checking middleware
const requireRole = (roleName) => {
  return (req, res, next) => {
    if (!req.user || !req.user.roles) {
      return res.status(403).json({
        success: false,
        message: "Access denied: No roles found",
      });
    }

    if (!req.user.roles.includes(roleName)) {
      return res.status(403).json({
        success: false,
        message: `Access denied: Required role ${roleName}`,
      });
    }

    next();
  };
};

// Check if user has any of the specified roles
const requireAnyRole = (roleNames) => {
  return (req, res, next) => {
    if (!req.user || !req.user.roles) {
      return res.status(403).json({
        success: false,
        message: "Access denied: No roles found",
      });
    }

    const hasRole = roleNames.some((roleName) =>
      req.user.roles.includes(roleName)
    );

    if (!hasRole) {
      return res.status(403).json({
        success: false,
        message: `Access denied: Required one of roles: ${roleNames.join(
          ", "
        )}`,
      });
    }

    next();
  };
};

module.exports = {
  authenticateToken,
  checkPermission,
  requireRole,
  requireAnyRole,
};
