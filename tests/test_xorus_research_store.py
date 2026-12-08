import tempfile
import unittest
from pathlib import Path
from xorus.research_store import append,open_store,status,SOURCES

class StoreTests(unittest.TestCase):
    def row(self):
        src,group=SOURCES["binance_book"]
        return {"source_id":src,"independence_group":group,"published_at":"2026-12-08T17:00:00+00:00",
                "collected_at":"2026-12-08T17:00:01+00:00","value":{"mid":123},"admission":"ALLOW"}
    def test_persistence_dedup_and_rights(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"research.sqlite"
            db=open_store(p)
            r={"observations":{"binance_book":self.row()}}
            self.assertEqual(append(db,r)["inserted"],1)
            r["observations"]["binance_book"]["collected_at"]="2026-12-08T17:00:02+00:00"
            self.assertEqual(append(db,r)["duplicates"],1)
            db.close()
            db=open_store(p)
            self.assertEqual(status(db)["stored_metadata"],1)
            row=db.execute("SELECT * FROM observation").fetchone()
            self.assertEqual(row[-2:],("unverified","ABSTAIN"))
            self.assertNotIn("123",str(row[1:]))
            db.close()
    def test_invalid_is_atomic(self):
        with tempfile.TemporaryDirectory() as d:
            db=open_store(Path(d)/"research.sqlite")
            bad=self.row()
            bad["independence_group"]="mirror"
            with self.assertRaises(ValueError): append(db,{"observations":{"binance_book":bad}})
            self.assertEqual(status(db)["stored_metadata"],0)
            bad=self.row()
            bad["published_at"]="2026-12-08T17:00:02+00:00"
            with self.assertRaises(ValueError): append(db,{"observations":{"binance_book":bad}})
            db.close()
    def test_append_only(self):
        import sqlite3
        with tempfile.TemporaryDirectory() as d:
            db=open_store(Path(d)/"research.sqlite")
            append(db,{"observations":{"binance_book":self.row()}})
            for sql in ("DELETE FROM observation","UPDATE observation SET admission='ABSTAIN'"):
                with self.assertRaises(sqlite3.IntegrityError): db.execute(sql)
            db.close()
