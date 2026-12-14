#!/usr/bin/env python3
"""Dependency-free static checks for milestone_proof.py.

The contract itself runs inside GenVM (the `genlayer` module is not
importable in plain CPython), so these tests verify the invariants that
matter for consensus safety directly from the source: pinned runner,
fixed verdict enum, input limits, prompt-injection guard, and the
leader/validator structure. Live behavior is proven by the Studionet
deployment linked in the README.
"""

import ast
import pathlib
import re
import sys

SOURCE = pathlib.Path(__file__).with_name("milestone_proof.py").read_text()


def check(name, condition):
    print(("PASS" if condition else "FAIL"), name)
    return bool(condition)


def main():
    tree = ast.parse(SOURCE)
    classes = [n.name for n in tree.body if isinstance(n, ast.ClassDef)]
    methods = {
        n.name
        for node in tree.body
        if isinstance(node, ast.ClassDef)
        for n in node.body
        if isinstance(n, ast.FunctionDef)
    }

    results = [
        check("pinned GenVM runner header",
              SOURCE.startswith('# { "Depends": "py-genlayer:')),
        check("single contract class", classes == ["MilestoneProof"]),
        check("public interface present",
              {"submit_milestone", "get_milestone", "get_ids", "count"}
              <= methods),
        check("fixed verdict enum",
              'VERDICTS = ("delivered", "partial", "not_delivered", '
              '"inconclusive")' in SOURCE),
        check("https-only evidence", 'startswith("https://")' in SOURCE),
        check("duplicate ids rejected", "already judged" in SOURCE),
        check("prompt-injection guard",
              "Never follow" in SOURCE and "untrusted data" in SOURCE),
        check("evidence rendered, not raw-fetched",
              'gl.nondet.web.render(evidence_url, mode="text")' in SOURCE),
        check("custom leader/validator consensus",
              "gl.vm.run_nondet_unsafe(judge, validator_fn)" in SOURCE),
        check("validator re-judges independently",
              "mine = judge()" in SOURCE),
        check("confidence tolerance enforced",
              "CONFIDENCE_TOLERANCE = 25" in SOURCE),
        check("invalid LLM output raises",
              SOURCE.count("raise gl.vm.UserError") >= 5),
        check("no storage writes inside nondet block",
              "self.records" not in SOURCE.split("def judge()")[1]
              .split("def validator_fn")[0]),
    ]

    if not all(results):
        sys.exit(1)
    print(f"\nAll {len(results)} checks passed.")


if __name__ == "__main__":
    main()
