# Headwater • Drainage mode

RILL1 drainage coverage=all

Use for playable rivers. The spring must reach the mouth and visit every wet cell exactly once. Trace the stream before announcing a pass. Report every detached loop with a tile coordinate that a designer can open. A seam check alone misses perfect islands of circulating water.

A board is a rectangle, north up. Read each two-character tile as inlet then outlet. N E S W are compass sides. A plus in the first slot creates a spring. A minus in the second creates a mouth. Two dots mark dry ground. Use exactly one distinct spring and mouth. No U-turns, branches, leaks, wrapping or diagonal links. Every exit must meet an inlet across the shared edge and vice versa.

In this finite graph the unique spring has no predecessor. A first repeated tile on its path would need two predecessors. It must therefore reach the mouth. Every remaining wet cell has one predecessor and one successor outside that path, forming disjoint cycles. A missing tile in the trace is a level error even if every edge matches.
