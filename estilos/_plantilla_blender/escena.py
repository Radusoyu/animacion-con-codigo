"""Plantilla: una esfera, dos luces y una cámara. Sustitúyela por tu película."""
import bpy
from math import radians, sin
def construir():
    global bola
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32); bola = bpy.context.object; bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new("m"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.48, .39, .87, 1); bola.data.materials.append(m)
    for e, x in ((600, -4), (200, 4)):
        l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = 3; o = bpy.data.objects.new("l", l); o.location = (x, -4, 5); o.rotation_euler = (radians(45), 0, radians(-45 if x < 0 else 45)); bpy.context.collection.objects.link(o)
    c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); c.location = (0, -9, 0); c.rotation_euler = (radians(90), 0, 0); bpy.context.collection.objects.link(c); bpy.context.scene.camera = c
def posar(t): bola.location.z = .6 * sin(t * 2)
