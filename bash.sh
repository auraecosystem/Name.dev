incus config device add INSTANCE cloud-init disk source=cloud-init:config
When relying on the `incus-agent` to apply the `cloud-init` configuration, the instance needs to have a set of file templates in place for:

* `/var/lib/cloud/seed/nocloud-net/meta-data`
* `/var/lib/cloud/seed/nocloud-net/network-config`
* `/var/lib/cloud/seed/nocloud-net/user-data`
* `/var/lib/cloud/seed/nocloud-net/vendor-data`

When making a new image, it's easiest to replicate those from one of our own `cloud-init` enabled images.

Those file templates get applied by the `incus-agent` on first boot. The
agent then triggers a reboot, causing `cloud-init` to run cleanly and
apply the configuration to the virtual machine.
