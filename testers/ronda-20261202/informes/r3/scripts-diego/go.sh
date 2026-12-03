#!/bin/bash
# go.sh "Y M D H Mi" 'json'
cd /home/user/IAN-APp/testers/ronda-20261202/informes/r3/scripts-diego
PASOS="$2" node run.mjs $1 ob.mjs 2>&1
