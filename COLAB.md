# Run Image Spatter in Google Colab

[Open the Image Spatter notebook in Colab](https://colab.research.google.com/github/Ahmetdoesreal/Image_Processing_Project/blob/academic-submission/Image_Spatter_Demo.ipynb) or [download the notebook file](https://raw.githubusercontent.com/Ahmetdoesreal/Image_Processing_Project/academic-submission/Image_Spatter_Demo.ipynb).

1. If you downloaded the `.ipynb`, open [Colab](https://colab.research.google.com/) and choose **File → Upload notebook**. Select `Image_Spatter_Demo.ipynb`.
2. Click **Connect** and choose **Runtime → Run all** to run the astronaut demo. The first cell downloads the engine, the 100 teaching images, and the other files used by the notebook from the public GitHub branch. A CPU runtime is enough.
3. For your own photo, enable `upload_in_colab` in **Review your own photo** and run that cell. You can also upload a file through the **Files** sidebar and enter a path such as `/content/photo.jpg` in `review_image_path`. Leave the checkbox off when entering a path or trying a sample. For the shop photo, set `review_sample_id` to `"three-040"` with the path empty.
4. Run **Automatic findings** to see matching details, changes in grain, and file notes. With an aligned earlier copy set as `review_reference_path`, it also shows a difference map. Run the **Custom image** cells for quality comparisons, crops, and exports.

To test another public branch, set `colab_branch` in **Set up the notebook** before the first run. The cell prints the branch and revision it loaded. To change branches or fetch the latest revision in Colab, choose **Runtime → Disconnect and delete runtime**, then reconnect and run setup again.

Files uploaded during analysis go to the Google-hosted runtime. Download experiment results from `/content/image-spatter/outputs/notebook` and custom exports from `/content/image-spatter/outputs/custom` through the **Files** sidebar before resetting the runtime. To store an editable notebook, choose **File → Save a copy in Drive**. For local analysis, use `./run.sh --notebook` and set an image path. [Google Colab FAQ](https://research.google.com/colaboratory/faq.html)
