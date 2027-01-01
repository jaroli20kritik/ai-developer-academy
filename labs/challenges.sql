CREATE TABLE ai_usage (id int PRIMARY KEY, tenant varchar(20), feature varchar(20), used_on date, tokens int, cost decimal(10,4));
INSERT INTO ai_usage VALUES
(1,'acme','chat','2026-12-01',1000,0.10),(2,'acme','rag','2026-12-02',4000,0.40),(3,'acme','chat','2026-12-03',2000,0.20),
(4,'globex','chat','2026-12-01',500,0.05),(5,'globex','rag','2026-12-03',1500,0.15);
CREATE TABLE documents (doc_id int, version int, title varchar(40), status varchar(12), PRIMARY KEY (doc_id, version));
INSERT INTO documents VALUES (1,1,'Leave policy','published'),(1,2,'Leave policy','published'),(1,3,'Leave policy','draft'),
(2,1,'Travel policy','published'),(3,1,'Bonus policy','draft');
CREATE TABLE document_roles (doc_id int, role varchar(20));
INSERT INTO document_roles VALUES (1,'employee'),(1,'hr'),(2,'employee'),(3,'hr');
-- <running>
SELECT tenant, used_on, cost,
       SUM(cost) OVER (PARTITION BY tenant ORDER BY used_on, id
                       ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_cost
FROM ai_usage
ORDER BY tenant, used_on, id;
-- </running>
-- <latest>
WITH ranked AS (
  SELECT doc_id, version, title,
         ROW_NUMBER() OVER (PARTITION BY doc_id ORDER BY version DESC) AS rn
  FROM documents
  WHERE status = 'published'
)
SELECT doc_id, version, title
FROM ranked
WHERE rn = 1
ORDER BY doc_id;
-- </latest>
-- <roles>
SELECT d.doc_id, d.version, d.title
FROM documents d
WHERE d.status = 'published'
  AND d.version = (SELECT MAX(p.version) FROM documents p
                   WHERE p.doc_id = d.doc_id AND p.status = 'published')
  AND EXISTS (SELECT 1 FROM document_roles r
              WHERE r.doc_id = d.doc_id AND r.role IN ('employee', 'hr'))
ORDER BY d.doc_id;
-- </roles>
