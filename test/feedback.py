"""Run the example with an installed PathSim and compare it with exponential decay."""

import runpy
from pathlib import Path

import matplotlib
import numpy as np

matplotlib.use("Agg")
example = runpy.run_path(str(Path(__file__).parents[1] / "src" / "feedback.py"))
time, (signal,) = example["out"].read()
np.testing.assert_allclose(time[[0, -1]], [0, 10])
assert np.all(np.diff(time) > 0)

# For x' = -x/2 the default SSPRK22 step uses 1 - z + z**2/2,
# where z = dt/2. The Taylor remainder bounds each local error by
# z**3/6. Both evolutions are contractive on this grid.
z = np.diff(time) / 2
assert np.all(z < 2)
np.testing.assert_allclose(signal, np.exp(-time / 2), rtol=0, atol=np.sum(z**3 / 6))
