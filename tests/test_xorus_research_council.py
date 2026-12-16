import unittest
from xorus.research_council import council,validate,reviewer
class CouncilTests(unittest.TestCase):
    def test_disabled(self):
        def never(*args,**kwargs): self.fail("unexpected network")
        self.assertEqual(council(never,{})["reviewers"]["grok"]["status"],"disabled")
    def test_schema(self):
        for v in ['{"concerns":["BUY"]}','{"concerns":[],"execute":true}','[]']:
            with self.assertRaises(ValueError): validate(v)
    def test_review(self):
        def read(url,body,token):
            self.assertNotIn("tools",body)
            self.assertEqual(token,"mock")
            return {"choices":[{"finish_reason":"stop","message":{"content":'{"concerns":["no_validated_edge"]}'}}]}
        r=council(read,{"XORUS_EXTERNAL_REVIEW":"1","XAI_API_KEY":"mock","XAI_MODEL":"mock","OPENAI_API_KEY":"mock","OPENAI_MODEL":"mock"})
        self.assertEqual(r["reviewers"]["grok"]["status"],"reviewed")
        self.assertEqual(r["reviewers"]["openai"]["status"],"reviewed")
        self.assertFalse(r["executable"])
    def test_error(self):
        def bad(*args,**kwargs): raise RuntimeError("secret")
        r=reviewer("grok",bad,{"XORUS_EXTERNAL_REVIEW":"1","XAI_API_KEY":"mock","XAI_MODEL":"mock"})
        self.assertEqual(r["status"],"unavailable")
        self.assertNotIn("secret",str(r))
