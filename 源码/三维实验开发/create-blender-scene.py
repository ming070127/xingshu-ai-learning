"""Run with Blender's bundled Python; builds the same quadratic as lab-math.js."""
import argparse
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument("--output", required=True)
parser.add_argument("--curvature", type=float, default=8)
parser.add_argument("--eta", type=float, default=0.12)
parser.add_argument("--render", action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
out = Path(args.output).resolve()
out.mkdir(parents=True, exist_ok=True)
assert 1 <= args.curvature <= 16 and 0 < args.eta <= 0.5
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

co, si = math.cos(0.48), math.sin(0.48)
h00 = co * co + args.curvature * si * si
h01 = (1 - args.curvature) * co * si
h11 = si * si + args.curvature * co * co
height_scale = 0.025


def loss(x, y):
    dx, dy = x - 1.2, y + 0.65
    return 0.5 * (h00 * dx * dx + 2 * h01 * dx * dy + h11 * dy * dy)


def material(name, color, metallic=0.0, emission=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = 0.36
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = emission
    return mat


surface_mat = material("Loss surface - teal", (0.035, 0.28, 0.33), 0.35)
gold = material("GD path - amber", (1.0, 0.60, 0.16), emission=0.5)
purple = material("Adam path - lavender", (0.65, 0.43, 1.0), emission=0.5)
mint = material("Global minimum", (0.40, 1.0, 0.75), emission=0.6)
grid_mat = material("Numerical surface grid", (0.13, 0.55, 0.61), emission=0.1)


def curve(name, points, mat, radius=0.015):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 2
    spline = data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, pos in zip(spline.points, points):
        point.co = (*pos, 1)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


nx, ny = 80, 68
verts = [(-4 + i / nx * 8, -3.2 + j / ny * 6.8,
          height_scale * loss(-4 + i / nx * 8, -3.2 + j / ny * 6.8))
         for j in range(ny + 1) for i in range(nx + 1)]
faces = []
for j in range(ny):
    for i in range(nx):
        a = j * (nx + 1) + i
        faces.append((a, a + 1, a + nx + 2, a + nx + 1))
mesh = bpy.data.meshes.new("Exact quadratic mesh")
mesh.from_pydata(verts, [], faces)
mesh.update()
surface = bpy.data.objects.new("Loss L(x,y); display z=0.025 L", mesh)
bpy.context.collection.objects.link(surface)
surface.data.materials.append(surface_mat)
for polygon in mesh.polygons:
    polygon.use_smooth = True
surface["formula"] = "L=0.5*(theta-theta*)^T H (theta-theta*); theta*=(1.2,-0.65)"
surface["curvature"] = args.curvature
surface["display_height_scale"] = height_scale
for i in range(0, nx + 1, 8):
    curve("Surface grid x", [(verts[j * (nx + 1) + i][0], verts[j * (nx + 1) + i][1],
                              verts[j * (nx + 1) + i][2] + 0.006) for j in range(ny + 1)], grid_mat, 0.006)
for j in range(0, ny + 1, 8):
    curve("Surface grid y", [(verts[j * (nx + 1) + i][0], verts[j * (nx + 1) + i][1],
                              verts[j * (nx + 1) + i][2] + 0.006) for i in range(nx + 1)], grid_mat, 0.006)

paths = {}
for method, mat in [("gd", gold), ("adam", purple)]:
    x, y = -2.8, 2.4
    momentum, variance = [0.0, 0.0], [0.0, 0.0]
    points = [(x, y, height_scale * loss(x, y) + 0.035)]
    values = [loss(x, y)]
    for t in range(1, 101):
        dx, dy = x - 1.2, y + 0.65
        gradient = [h00 * dx + h01 * dy, h01 * dx + h11 * dy]
        pos = [x, y]
        for k in range(2):
            if method == "gd":
                pos[k] -= args.eta * gradient[k]
            else:
                momentum[k] = 0.9 * momentum[k] + 0.1 * gradient[k]
                variance[k] = 0.99 * variance[k] + 0.01 * gradient[k] ** 2
                pos[k] -= args.eta * (momentum[k] / (1 - 0.9 ** t)) / (
                    math.sqrt(variance[k] / (1 - 0.99 ** t)) + 1e-8)
        x, y = pos
        if not math.isfinite(x + y) or abs(x) > 40 or abs(y) > 40:
            break
        points.append((x, y, height_scale * loss(x, y) + 0.035))
        values.append(loss(x, y))
    curve(method + " actual optimization trajectory", points, mat, 0.025)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=0.10, location=points[-1])
    bpy.context.object.name = method + " current parameter"
    bpy.context.object.data.materials.append(mat)
    paths[method] = {"positions": [[p[0], p[1]] for p in points], "losses": values}

bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.10, location=(1.2, -0.65, 0.08))
bpy.context.object.name = "Unregularized global minimum"
bpy.context.object.data.materials.append(mint)

scene = bpy.context.scene
scene.world.color = (0.04, 0.04, 0.04)
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 16
scene.render.resolution_x = 1000
scene.render.resolution_y = 680
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.film_transparent = True
for name, location, energy, size in [("Key", (1, -3, 9), 1600, 7), ("Fill", (-5, 3, 7), 1200, 5)]:
    bpy.ops.object.light_add(type="AREA", location=location)
    light = bpy.context.object
    light.name = name
    light.data.energy = energy
    light.data.shape = "DISK"
    light.data.size = size
    light.rotation_euler = (Vector((0, 0, 1)) - light.location).to_track_quat("-Z", "Y").to_euler()
bpy.ops.object.camera_add(location=(10, -13, 12))
scene.camera = bpy.context.object
scene.camera.rotation_euler = (Vector((0, 0, 1.8)) - scene.camera.location).to_track_quat("-Z", "Y").to_euler()
scene.camera.data.type = "ORTHO"
scene.camera.data.ortho_scale = 16.8
scene.render.filepath = str(out / "loss-terrain-preview.png")
bpy.ops.wm.save_as_mainfile(filepath=str(out / "loss-terrain.blend"))
# Convert curve geometry in export copy, leaving editable curves in the .blend.
bpy.ops.object.select_all(action="DESELECT")
for obj in scene.objects:
    if obj.type == "CURVE":
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
bpy.ops.object.convert(target="MESH")
bpy.ops.export_scene.gltf(filepath=str(out / "loss-terrain.glb"), export_format="GLB",
                          export_cameras=False, export_lights=False)
(out / "model-data.json").write_text(json.dumps({
    "blender_version": bpy.app.version_string, "curvature": args.curvature,
    "eta": args.eta, "height_scale": height_scale,
    "surface_vertices": len(verts), "surface_faces": len(faces), "paths": paths,
    "note": "Synthetic quadratic teaching example; snapshot, not a full neural-network training run."
}, indent=2), encoding="utf-8")
if args.render:
    bpy.ops.render.render(write_still=True)
print("PROJECT_MODEL_EXPORT_OK", flush=True)
