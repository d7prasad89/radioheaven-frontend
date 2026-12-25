select * from tbl2 join tbl1 on tbl2.id = tbl1.id where
 (select * from tbl2 where tbl1.id != tbl2.id) is not null;