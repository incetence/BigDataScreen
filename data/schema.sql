CREATE TABLE IF NOT EXISTS host_detail (
  hostid VARCHAR(32) NOT NULL PRIMARY KEY,
  hostname VARCHAR(128) NOT NULL,
  owner VARCHAR(64) NOT NULL,
  model VARCHAR(64) NOT NULL,
  location1 VARCHAR(64) NOT NULL,
  location2 VARCHAR(64) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS mod_detail (
  `mod` VARCHAR(64) NOT NULL PRIMARY KEY,
  `type` ENUM('disk', 'pref') NOT NULL,
  description VARCHAR(255) NOT NULL,
  unit VARCHAR(32) NOT NULL DEFAULT '',
  tag VARCHAR(64) NOT NULL,
  INDEX idx_mod_type_tag (`type`, tag)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS tsar_detail (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ts BIGINT NOT NULL,
  collected_at DATETIME NOT NULL,
  hostid VARCHAR(32) NOT NULL,
  `type` ENUM('disk', 'pref') NOT NULL,
  `mod` VARCHAR(64) NOT NULL,
  value DECIMAL(18, 4) NOT NULL,
  tag VARCHAR(64) NOT NULL,
  UNIQUE KEY uniq_tsar_sample (ts, hostid, `type`, `mod`),
  INDEX idx_tsar_mod_ts (`mod`, ts),
  INDEX idx_tsar_type_tag_ts (`type`, tag, ts),
  INDEX idx_tsar_host_ts (hostid, ts),
  CONSTRAINT fk_tsar_host FOREIGN KEY (hostid) REFERENCES host_detail (hostid),
  CONSTRAINT fk_tsar_mod FOREIGN KEY (`mod`) REFERENCES mod_detail (`mod`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
