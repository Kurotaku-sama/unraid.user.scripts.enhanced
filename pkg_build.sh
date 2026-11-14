#!/bin/bash

# Folder of this script, resolved through links, so the build works from any working directory
script_dir="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")"

# The plugin name is the name of the one .plg file next to this script, so the same script works in every plugin repository
plg_files=("$script_dir"/*.plg)

if [[ ${#plg_files[@]} -ne 1 || ! -f "${plg_files[0]}" ]]; then
    echo "Expected exactly one .plg file in $script_dir"
    exit 1
fi

plugin="$(basename "${plg_files[0]}" .plg)"

tmp_dir="/tmp/tmp.$(( RANDOM * 19318203981230 + 40 ))"
version=$(date +"%Y.%m.%d")
archive="$script_dir/archive"
target="$tmp_dir/usr/local/emhttp/plugins/$plugin"

# Create dirs
mkdir -p "$target" "$archive"

# Copy source files into temp build dir
cp -R -p "$script_dir/source/." "$target/"
chown -R root:root "$target"
chmod -R 0755 "$target"

# Determine final filename
output_name="${plugin}-${version}.txz"
count=1
used_count=false
while [[ -e "$archive/$output_name" ]]; do
    output_name="${plugin}-${version}-${count}.txz"
    ((count++))
    used_count=true
done

# Create archive in safe temp path
cd "$tmp_dir"
tmp_output="/tmp/$output_name"
makepkg -l n -c n "$tmp_output" > /dev/null 2>&1

# Abort if build failed
[[ ! -f "$tmp_output" ]] && echo "makepkg failed" && rm -rf "$tmp_dir" && exit 1

# Move archive back to archive folder
mv "$tmp_output" "$archive"
rm -rf "$tmp_dir"

# Output summary
echo -e "Version: ${version}$([[ "$used_count" == true ]] && echo "-$((count-1))")"
echo -e "MD5: $(md5sum "$archive/$output_name" | awk '{print $1}')"