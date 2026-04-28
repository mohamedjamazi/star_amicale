USE star_amicale;
ALTER TABLE users MODIFY COLUMN user_permission VARCHAR(255) NULL;
UPDATE users u
LEFT JOIN (
    SELECT user_id, GROUP_CONCAT(permission ORDER BY permission SEPARATOR ',') AS permissions_csv
    FROM user_permissions
    GROUP BY user_id
) up ON up.user_id = u.id
SET u.user_permission = up.permissions_csv
WHERE up.user_id IS NOT NULL;
DROP TABLE IF EXISTS user_permissions;
SHOW COLUMNS FROM users LIKE 'user_permission';
SELECT id, matricule, user_permission FROM users WHERE user_permission IS NOT NULL ORDER BY id;
